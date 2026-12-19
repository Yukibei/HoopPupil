package hoop.ballshow.basketball.service.impl;

import hoop.ballshow.basketball.match.domain.BballMatch;
import hoop.ballshow.basketball.match.domain.BballPlayerStats;
import hoop.ballshow.basketball.match.mapper.BballMatchMapper;
import hoop.ballshow.basketball.match.mapper.BballPlayerStatsMapper;
import hoop.ballshow.basketball.match.mapper.BballShotChartMapper;
import hoop.ballshow.basketball.player.domain.BballPlayer;
import hoop.ballshow.basketball.player.domain.BballTeam;
import hoop.ballshow.basketball.player.mapper.BballPlayerMapper;
import hoop.ballshow.basketball.player.mapper.BballTeamMapper;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.dashboard.client.NbaBoxScoreClient;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Date;
import java.util.List;
import java.util.Map;

@Component
public class BasketballLiveBoxScoreSyncSupport
{
    private static final String UPDATE_USER = "nba-live-sync";

    @Resource
    private NbaBoxScoreClient nbaBoxScoreClient;

    @Resource
    private BballMatchMapper bballMatchMapper;

    @Resource
    private BballPlayerMapper bballPlayerMapper;

    @Resource
    private BballTeamMapper bballTeamMapper;

    @Resource
    private BballPlayerStatsMapper bballPlayerStatsMapper;

    @Resource
    private BballShotChartMapper bballShotChartMapper;

    @Resource
    private BasketballSyntheticShotChartSupport basketballSyntheticShotChartSupport;

    public StatsSyncSummary syncBoxScoreStats(List<Map<String, Object>> matches)
    {
        StatsSyncSummary result = new StatsSyncSummary();
        if (matches == null || matches.isEmpty())
        {
            return result;
        }

        for (Map<String, Object> matchItem : matches)
        {
            String gameId = resolveGameId(matchItem);
            if (StringUtils.isBlank(gameId) || gameId.toUpperCase().startsWith("MOCK"))
            {
                continue;
            }
            if (!shouldSyncBoxScore(matchItem.get("status")))
            {
                continue;
            }

            BballMatch localMatch = bballMatchMapper.selectBballMatchByNbaGameId(gameId);
            if (localMatch == null || localMatch.getMatchId() == null)
            {
                continue;
            }

            Map<String, Object> boxScore = nbaBoxScoreClient.getBoxScore(gameId);
            Object playersObj = boxScore.get("players");
            if (!(playersObj instanceof List))
            {
                continue;
            }

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> players = (List<Map<String, Object>>) playersObj;
            if (players.isEmpty())
            {
                continue;
            }

            for (Map<String, Object> playerPayload : players)
            {
                BballPlayer player = resolvePlayer(playerPayload);
                if (player == null || player.getPlayerId() == null)
                {
                    continue;
                }

                BballPlayerStats stats = buildStats(localMatch, player.getPlayerId(), playerPayload);
                BballPlayerStats existing = bballPlayerStatsMapper.selectByMatchAndPlayerId(localMatch.getMatchId(), player.getPlayerId());
                if (existing == null)
                {
                    stats.setCreateBy(UPDATE_USER);
                    stats.setCreateTime(DateUtils.getNowDate());
                    bballPlayerStatsMapper.insertBballPlayerStats(stats);
                }
                else
                {
                    stats.setStatId(existing.getStatId());
                    stats.setUpdateBy(UPDATE_USER);
                    stats.setUpdateTime(DateUtils.getNowDate());
                    bballPlayerStatsMapper.updateBballPlayerStats(stats);
                }

                result.upsertedStatCount++;
                result.syntheticShotCount += insertSyntheticShotRowsIfMissing(localMatch, stats);
            }
        }

        return result;
    }

    private int insertSyntheticShotRowsIfMissing(BballMatch match, BballPlayerStats stats)
    {
        Long count = bballShotChartMapper.countByMatchAndPlayer(match.getMatchId(), stats.getPlayerId());
        if (count != null && count > 0)
        {
            return 0;
        }

        List<hoop.ballshow.basketball.match.domain.BballShotChart> rows =
                basketballSyntheticShotChartSupport.buildSyntheticShotRows(match, stats, UPDATE_USER);
        if (rows.isEmpty())
        {
            return 0;
        }
        bballShotChartMapper.batchInsertBballShotChart(rows);
        return rows.size();
    }

    private BballPlayerStats buildStats(BballMatch match, Long playerId, Map<String, Object> payload)
    {
        int points = toInt(payload, "pts", "points");
        int rebounds = toInt(payload, "reb", "rebounds");
        int assists = toInt(payload, "ast", "assists");
        int steals = toInt(payload, "stl", "steals");
        int blocks = toInt(payload, "blk", "blocks");
        int turnovers = toInt(payload, "turnovers", "tov");
        int fouls = toInt(payload, "fouls", "pf");
        int plusMinus = toInt(payload, "plusMinus", "plus_minus");

        int fgMade = fallbackFieldGoalMade(payload, points);
        int fgAttempted = fallbackFieldGoalAttempted(payload, fgMade);
        int threeMade = Math.min(toInt(payload, "threeMade", "three_made", "fg3m"), fgMade);
        int threeAttempted = Math.min(toInt(payload, "threeAttempted", "three_attempted", "fg3a"), fgAttempted);
        if (threeAttempted < threeMade)
        {
            threeAttempted = threeMade;
        }

        int ftMade = Math.min(toInt(payload, "ftMade", "ft_made", "ftm"), Math.max(0, points));
        int ftAttempted = Math.max(ftMade, toInt(payload, "ftAttempted", "ft_attempted", "fta"));

        BballPlayerStats stats = new BballPlayerStats();
        stats.setPlayerId(playerId);
        stats.setMatchId(match.getMatchId());
        stats.setSeason(resolveSeason(match));
        stats.setPoints(points);
        stats.setRebounds(rebounds);
        stats.setAssists(assists);
        stats.setSteals(steals);
        stats.setBlocks(blocks);
        stats.setTurnovers(turnovers);
        stats.setMinutesPlayed(parseMinutes(payload.get("min")));
        stats.setFgMade(fgMade);
        stats.setFgAttempted(fgAttempted);
        stats.setThreeMade(threeMade);
        stats.setThreeAttempted(threeAttempted);
        stats.setFtMade(ftMade);
        stats.setFtAttempted(ftAttempted);
        stats.setFouls(fouls);
        stats.setPlusMinus(plusMinus);
        stats.setDelFlag("0");
        stats.setRemark("实时外部同步");
        return stats;
    }

    private BballPlayer resolvePlayer(Map<String, Object> payload)
    {
        Long externalPlayerId = toLong(payload.get("playerId"));
        Long externalTeamId = toLong(payload.get("teamId"));
        String nameZh = asText(payload.get("playerNameZh"));
        String name = asText(payload.get("playerName"));

        if (externalPlayerId != null)
        {
            BballPlayer byExternalId = bballPlayerMapper.selectActivePlayerByExternalId(externalPlayerId);
            if (byExternalId != null)
            {
                return byExternalId;
            }
        }

        BballTeam localTeam = externalTeamId == null ? null : bballTeamMapper.selectActiveTeamByExternalId(externalTeamId);
        if (localTeam != null && localTeam.getTeamId() != null)
        {
            if (StringUtils.isNotBlank(nameZh))
            {
                BballPlayer byName = bballPlayerMapper.selectActivePlayerByNameAndTeam(localTeam.getTeamId(), nameZh);
                if (byName != null)
                {
                    return byName;
                }
            }
            if (StringUtils.isNotBlank(name))
            {
                BballPlayer byName = bballPlayerMapper.selectActivePlayerByNameAndTeam(localTeam.getTeamId(), name);
                if (byName != null)
                {
                    return byName;
                }
            }
        }

        if (StringUtils.isNotBlank(nameZh))
        {
            BballPlayer byName = bballPlayerMapper.selectActivePlayerByName(nameZh);
            if (byName != null)
            {
                return byName;
            }
        }
        if (StringUtils.isNotBlank(name))
        {
            return bballPlayerMapper.selectActivePlayerByName(name);
        }
        return null;
    }

    private boolean shouldSyncBoxScore(Object statusValue)
    {
        String status = asText(statusValue).toLowerCase();
        return !("scheduled".equals(status) || "0".equals(status) || "未开始".equals(status));
    }

    private String resolveGameId(Map<String, Object> match)
    {
        String gameId = asText(match.get("gameId"));
        if (StringUtils.isBlank(gameId))
        {
            gameId = asText(match.get("id"));
        }
        return gameId;
    }

    private int fallbackFieldGoalMade(Map<String, Object> payload, int points)
    {
        int fromPayload = toInt(payload, "fgMade", "fg_made", "fgm", "fieldGoalsMade");
        if (fromPayload > 0)
        {
            return fromPayload;
        }
        return Math.max(0, Math.round(points * 0.36f));
    }

    private int fallbackFieldGoalAttempted(Map<String, Object> payload, int fgMade)
    {
        int fromPayload = toInt(payload, "fgAttempted", "fg_attempted", "fga", "fieldGoalsAttempted");
        if (fromPayload > 0)
        {
            return Math.max(fromPayload, fgMade);
        }
        return Math.max(fgMade, Math.round(fgMade * 2.1f));
    }

    private String resolveSeason(BballMatch match)
    {
        if (match != null && StringUtils.isNotBlank(match.getSeason()))
        {
            return match.getSeason();
        }
        Date matchDate = match == null ? null : match.getMatchDate();
        LocalDate date = matchDate == null
                ? LocalDate.now()
                : matchDate.toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
        int startYear = date.getMonthValue() >= 7 ? date.getYear() : date.getYear() - 1;
        return String.format("%d-%02d", startYear, (startYear + 1) % 100);
    }

    private BigDecimal parseMinutes(Object minuteValue)
    {
        String minuteText = asText(minuteValue);
        if (StringUtils.isBlank(minuteText))
        {
            return BigDecimal.ZERO;
        }
        if (minuteText.contains(":"))
        {
            String[] pieces = minuteText.split(":");
            int minute = safeInt(pieces, 0);
            int second = safeInt(pieces, 1);
            return BigDecimal.valueOf(minute)
                    .add(BigDecimal.valueOf(second).divide(BigDecimal.valueOf(60), 1, RoundingMode.HALF_UP));
        }
        try
        {
            return new BigDecimal(minuteText).setScale(1, RoundingMode.HALF_UP);
        }
        catch (Exception ignored)
        {
            return BigDecimal.ZERO;
        }
    }

    private int toInt(Map<String, Object> payload, String... keys)
    {
        for (String key : keys)
        {
            Object value = payload.get(key);
            Long parsed = toLong(value);
            if (parsed != null)
            {
                return Math.max(0, parsed.intValue());
            }
        }
        return 0;
    }

    private Long toLong(Object value)
    {
        if (value == null)
        {
            return null;
        }
        if (value instanceof Number)
        {
            return ((Number) value).longValue();
        }
        String text = String.valueOf(value).trim();
        if (StringUtils.isBlank(text))
        {
            return null;
        }
        try
        {
            return Long.parseLong(text);
        }
        catch (Exception ignored)
        {
            return null;
        }
    }

    private String asText(Object value)
    {
        return value == null ? "" : String.valueOf(value).trim();
    }

    private int safeInt(String[] parts, int index)
    {
        if (parts == null || index >= parts.length)
        {
            return 0;
        }
        try
        {
            return Math.max(0, Integer.parseInt(parts[index]));
        }
        catch (Exception ignored)
        {
            return 0;
        }
    }

    public static class StatsSyncSummary
    {
        private int upsertedStatCount = 0;
        private int syntheticShotCount = 0;

        public int getUpsertedStatCount()
        {
            return upsertedStatCount;
        }

        public int getSyntheticShotCount()
        {
            return syntheticShotCount;
        }
    }
}
