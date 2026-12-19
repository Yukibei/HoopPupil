package hoop.ballshow.basketball.service.impl;

import hoop.ballshow.basketball.match.domain.PlayerSeasonAvgVO;
import hoop.ballshow.basketball.match.vo.HeatmapVO;
import hoop.ballshow.basketball.match.vo.PlayerCompareVO;
import hoop.ballshow.basketball.match.vo.PlayerTrendVO;
import hoop.ballshow.basketball.match.vo.ShotSummaryVO;
import hoop.ballshow.basketball.match.vo.ZoneHeatVO;
import hoop.ballshow.basketball.player.domain.BballPlayer;
import hoop.ballshow.basketball.player.mapper.BballPlayerMapper;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class BasketballDataFallbackService
{
    private static final List<String> METRICS = Arrays.asList("points", "rebounds", "assists", "steals", "blocks");

    @Resource
    private BballPlayerMapper bballPlayerMapper;

    public Map<String, Object> buildFallbackLeaderboardSnapshot(Integer topLimit)
    {
        int limit = normalizeTopLimit(topLimit);
        String season = currentSeasonLabel();
        List<BballPlayer> players = loadActivePlayers();

        Map<String, Object> leaderboards = new LinkedHashMap<>();
        Map<String, Object> seasonAverage = new LinkedHashMap<>();
        Map<String, Object> singleGame = new LinkedHashMap<>();
        for (String metric : METRICS)
        {
            seasonAverage.put(metric, buildSeasonAverageEntries(players, metric, season, limit));
            singleGame.put(metric, buildSingleGameEntries(players, metric, season, limit));
        }
        leaderboards.put("seasonAverage", seasonAverage);
        leaderboards.put("singleGame", singleGame);

        int playerCount = players.size();
        int seasonStatCount = playerCount * 8;
        int statCount = playerCount * 14;

        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("latestSeason", season);
        snapshot.put("playerCount", playerCount);
        snapshot.put("statCount", statCount);
        snapshot.put("seasonStatCount", seasonStatCount);
        snapshot.put("coverageText", String.format("外部统计源暂不可用，当前展示模拟样本：%s 赛季 %d 场，覆盖 %d 名球员", season, seasonStatCount, playerCount));
        snapshot.put("leaderboards", leaderboards);
        return snapshot;
    }

    public List<PlayerSeasonAvgVO> buildFallbackSeasonAverages(Long playerId)
    {
        long seed = safeSeed(playerId, "seasonAvg");
        List<PlayerSeasonAvgVO> items = new ArrayList<>();
        PlayerSeasonAvgVO vo = new PlayerSeasonAvgVO();
        vo.setSeason(currentSeasonLabel());
        vo.setGames(12 + (int) (seed % 18));
        vo.setAvgPoints(decimalValue(12 + (seed % 21) + fraction(seed, 3)));
        vo.setAvgRebounds(decimalValue(3 + (seed % 9) + fraction(seed, 5)));
        vo.setAvgAssists(decimalValue(2 + (seed % 8) + fraction(seed, 7)));
        vo.setAvgSteals(decimalValue(0.8 + fraction(seed, 11)));
        vo.setAvgBlocks(decimalValue(0.4 + fraction(seed, 13)));
        vo.setAvgTurnovers(decimalValue(1.5 + fraction(seed, 17)));
        vo.setAvgMinutes(decimalValue(26 + (seed % 11) + fraction(seed, 19)));
        vo.setAvgFouls(decimalValue(1.7 + fraction(seed, 23)));
        vo.setAvgPlusMinus(decimalValue(-1 + (seed % 8) + fraction(seed, 29)));
        vo.setFgPct(decimalValue(44 + (seed % 12) + fraction(seed, 31)));
        vo.setThreePct(decimalValue(31 + (seed % 11) + fraction(seed, 37)));
        vo.setFtPct(decimalValue(72 + (seed % 15) + fraction(seed, 41)));
        items.add(vo);
        return items;
    }

    public HeatmapVO buildFallbackHeatmap(Long playerId, String season)
    {
        long seed = safeSeed(playerId, StringUtils.defaultIfBlank(season, "heatmap"));
        int totalAttempted = 36 + (int) (seed % 55);

        int paintAttempted = Math.max(8, Math.round(totalAttempted * (0.28f + ((seed % 11) / 100f))));
        int threeAttempted = Math.max(10, Math.round(totalAttempted * (0.36f + ((seed % 9) / 100f))));
        int midAttempted = Math.max(6, totalAttempted - paintAttempted - threeAttempted);
        int normalizedTotalAttempted = paintAttempted + threeAttempted + midAttempted;

        double paintPct = 0.52 + ((seed % 8) / 100.0);
        double midPct = 0.39 + ((seed % 7) / 100.0);
        double threePct = 0.34 + ((seed % 9) / 100.0);

        int paintMade = Math.min(paintAttempted, (int) Math.round(paintAttempted * paintPct));
        int midMade = Math.min(midAttempted, (int) Math.round(midAttempted * midPct));
        int threeMade = Math.min(threeAttempted, (int) Math.round(threeAttempted * threePct));

        List<ZoneHeatVO> zones = new ArrayList<>();
        zones.add(zone("paint", "篮下", paintMade, paintAttempted, paintPct, 0.50, 0.85));
        zones.add(zone("mid_left", "中距离左侧", split(midMade, 0.52), split(midAttempted, 0.52), midPct, 0.30, 0.55));
        zones.add(zone("mid_right", "中距离右侧", midMade - split(midMade, 0.52), midAttempted - split(midAttempted, 0.52), midPct, 0.70, 0.55));
        zones.add(zone("left_wing", "左翼三分", split(threeMade, 0.5), split(threeAttempted, 0.5), threePct, 0.20, 0.40));
        zones.add(zone("right_wing", "右翼三分", threeMade - split(threeMade, 0.5), threeAttempted - split(threeAttempted, 0.5), threePct, 0.80, 0.40));

        ShotSummaryVO summary = new ShotSummaryVO();
        summary.setTotalMade(paintMade + midMade + threeMade);
        summary.setTotalAttempted(normalizedTotalAttempted);
        summary.setTotalPct(rate(summary.getTotalMade(), summary.getTotalAttempted()));
        summary.setPaintMade(paintMade);
        summary.setPaintAttempted(paintAttempted);
        summary.setPaintPct(rate(paintMade, paintAttempted));
        summary.setMidMade(midMade);
        summary.setMidAttempted(midAttempted);
        summary.setMidPct(rate(midMade, midAttempted));
        summary.setThreeMade(threeMade);
        summary.setThreeAttempted(threeAttempted);
        summary.setThreePct(rate(threeMade, threeAttempted));

        HeatmapVO heatmapVO = new HeatmapVO();
        heatmapVO.setZones(zones);
        heatmapVO.setSummary(summary);
        return heatmapVO;
    }

    public PlayerCompareVO buildFallbackPlayerCompare(Long playerId)
    {
        BballPlayer player = playerId == null ? null : bballPlayerMapper.selectBballPlayerByPlayerId(playerId);
        long seed = safeSeed(playerId, "compare");

        PlayerCompareVO vo = new PlayerCompareVO();
        vo.setPlayerId(playerId == null ? 0L : playerId);
        vo.setPlayerName(player == null ? "模拟球员" : StringUtils.defaultIfBlank(player.getPlayerName(), "模拟球员"));
        vo.setTeamName(player == null ? "模拟球队" : StringUtils.defaultIfBlank(player.getTeamName(), "模拟球队"));
        vo.setGamesPlayed(12 + (int) (seed % 28));
        vo.setAvgPoints(decimalValue(12 + (seed % 20) + fraction(seed, 2)));
        vo.setAvgRebounds(decimalValue(3 + (seed % 9) + fraction(seed, 3)));
        vo.setAvgAssists(decimalValue(2 + (seed % 8) + fraction(seed, 5)));
        vo.setAvgSteals(decimalValue(0.7 + fraction(seed, 7)));
        vo.setAvgBlocks(decimalValue(0.3 + fraction(seed, 11)));
        vo.setFgPct(decimalRatio(0.43 + fraction(seed, 13) * 0.2));
        vo.setThreePct(decimalRatio(0.31 + fraction(seed, 17) * 0.15));
        vo.setFtPct(decimalRatio(0.72 + fraction(seed, 19) * 0.18));
        return vo;
    }

    public List<PlayerTrendVO> buildFallbackTrend(Long playerId, String stat, Integer limit)
    {
        int normalizedLimit = Math.max(3, Math.min(limit == null ? 6 : limit, 12));
        long seed = safeSeed(playerId, StringUtils.defaultIfBlank(stat, "points"));
        List<PlayerTrendVO> trend = new ArrayList<>();

        double base = resolveTrendBase(StringUtils.defaultIfBlank(stat, "points"));
        base += (seed % 7);

        for (int i = 0; i < normalizedLimit; i++)
        {
            double wave = ((seed + i * 17) % 9) - 4;
            int value = Math.max(0, (int) Math.round(base + wave));
            PlayerTrendVO point = new PlayerTrendVO();
            point.setMatchId(900000L + (seed % 10000) + i);
            point.setMatchDate(LocalDate.now().minusDays(i * 2L).toString());
            point.setValue(value);
            trend.add(point);
        }
        trend.sort(Comparator.comparing(PlayerTrendVO::getMatchDate).reversed());
        return trend;
    }

    private List<BballPlayer> loadActivePlayers()
    {
        BballPlayer query = new BballPlayer();
        query.setStatus("0");
        query.setDelFlag("0");
        List<BballPlayer> players = bballPlayerMapper.selectBballPlayerList(query);
        if (players == null)
        {
            return new ArrayList<>();
        }
        return players;
    }

    private List<Map<String, Object>> buildSeasonAverageEntries(
            List<BballPlayer> players,
            String metric,
            String season,
            int limit)
    {
        List<Map<String, Object>> entries = new ArrayList<>();
        for (BballPlayer player : players)
        {
            Map<String, Object> row = createEntry(player, metric, season, true);
            entries.add(row);
        }
        entries.sort((a, b) -> Double.compare(toDouble(b.get("metricValue")), toDouble(a.get("metricValue"))));
        return applyRank(entries, limit);
    }

    private List<Map<String, Object>> buildSingleGameEntries(
            List<BballPlayer> players,
            String metric,
            String season,
            int limit)
    {
        List<Map<String, Object>> entries = new ArrayList<>();
        for (BballPlayer player : players)
        {
            Map<String, Object> row = createEntry(player, metric, season, false);
            entries.add(row);
        }
        entries.sort((a, b) -> Double.compare(toDouble(b.get("metricValue")), toDouble(a.get("metricValue"))));
        return applyRank(entries, limit);
    }

    private Map<String, Object> createEntry(BballPlayer player, String metric, String season, boolean seasonAverage)
    {
        long seed = safeSeed(player.getPlayerId(), metric + (seasonAverage ? "_avg" : "_single"));
        double metricValue = resolveMetricValue(metric, seed);
        if (!seasonAverage)
        {
            metricValue = Math.round(metricValue * (1.12 + fraction(seed, 17) * 0.5));
        }

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("rank", 0);
        row.put("playerId", player.getPlayerId());
        row.put("playerName", StringUtils.defaultIfBlank(player.getPlayerName(), "模拟球员"));
        row.put("teamId", player.getTeamId());
        row.put("teamName", StringUtils.defaultIfBlank(player.getTeamName(), "模拟球队"));
        row.put("avatarUrl", resolveAvatarUrl(player));
        row.put("position", StringUtils.defaultString(player.getPosition()));
        row.put("season", season);
        row.put("matchId", seasonAverage ? "" : String.format("SIM-%04d", (seed % 9999)));
        row.put("metricValue", seasonAverage ? round(metricValue, 1) : Math.round(metricValue));
        row.put("sampleCount", seasonAverage ? (8 + (seed % 18)) : 0);
        return row;
    }

    private List<Map<String, Object>> applyRank(List<Map<String, Object>> entries, int limit)
    {
        List<Map<String, Object>> ranked = new ArrayList<>();
        int size = Math.min(limit, entries.size());
        for (int i = 0; i < size; i++)
        {
            Map<String, Object> row = entries.get(i);
            row.put("rank", i + 1);
            ranked.add(row);
        }
        return ranked;
    }

    private ZoneHeatVO zone(String code, String name, int made, int attempted, double pct, double x, double y)
    {
        ZoneHeatVO zoneHeatVO = new ZoneHeatVO();
        zoneHeatVO.setZoneCode(code);
        zoneHeatVO.setZoneName(name);
        zoneHeatVO.setFgMade(made);
        zoneHeatVO.setFgAttempted(attempted);
        zoneHeatVO.setFgPct(round(Math.max(0.01, Math.min(0.9, pct)), 3));
        zoneHeatVO.setX(x);
        zoneHeatVO.setY(y);
        return zoneHeatVO;
    }

    private int split(int value, double ratio)
    {
        return Math.max(0, Math.min(value, (int) Math.round(value * ratio)));
    }

    private double rate(int made, int attempted)
    {
        return attempted <= 0 ? 0.0 : round((double) made / (double) attempted, 3);
    }

    private double round(double value, int scale)
    {
        return BigDecimal.valueOf(value).setScale(scale, RoundingMode.HALF_UP).doubleValue();
    }

    private BigDecimal decimalValue(double value)
    {
        return BigDecimal.valueOf(value).setScale(1, RoundingMode.HALF_UP);
    }

    private BigDecimal decimalRatio(double value)
    {
        return BigDecimal.valueOf(value).setScale(3, RoundingMode.HALF_UP);
    }

    private double fraction(long seed, int salt)
    {
        return ((seed + salt * 131L) % 100) / 100.0;
    }

    private long safeSeed(Long playerId, String salt)
    {
        long id = playerId == null ? 997L : Math.abs(playerId);
        long saltValue = salt == null ? 31L : Math.abs(salt.hashCode());
        return id * 1_315_423_911L + saltValue;
    }

    private int normalizeTopLimit(Integer topLimit)
    {
        if (topLimit == null)
        {
            return 10;
        }
        return Math.max(1, Math.min(topLimit, 30));
    }

    private String currentSeasonLabel()
    {
        LocalDate now = LocalDate.now();
        int startYear = now.getMonthValue() >= 7 ? now.getYear() : now.getYear() - 1;
        return String.format("%d-%02d", startYear, (startYear + 1) % 100);
    }

    private double toDouble(Object value)
    {
        if (value == null)
        {
            return 0;
        }
        try
        {
            return Double.parseDouble(String.valueOf(value));
        }
        catch (Exception ignored)
        {
            return 0;
        }
    }

    private String resolveAvatarUrl(BballPlayer player)
    {
        if (player == null)
        {
            return "";
        }
        if (StringUtils.isNotBlank(player.getAvatarUrl()))
        {
            return player.getAvatarUrl();
        }
        if (player.getExternalPlayerId() == null)
        {
            return "";
        }
        return String.format(
                "https://cdn.nba.com/headshots/nba/latest/1040x760/%d.png",
                player.getExternalPlayerId()
        );
    }

    private double resolveTrendBase(String stat)
    {
        if ("rebounds".equals(stat))
        {
            return 6.0;
        }
        if ("assists".equals(stat))
        {
            return 5.0;
        }
        if ("steals".equals(stat))
        {
            return 1.4;
        }
        if ("blocks".equals(stat))
        {
            return 1.0;
        }
        return 21.0;
    }

    private double resolveMetricValue(String metric, long seed)
    {
        if ("rebounds".equals(metric))
        {
            return 4 + (seed % 11) + fraction(seed, 3);
        }
        if ("assists".equals(metric))
        {
            return 3 + (seed % 10) + fraction(seed, 5);
        }
        if ("steals".equals(metric))
        {
            return 0.8 + (seed % 4) + fraction(seed, 7);
        }
        if ("blocks".equals(metric))
        {
            return 0.6 + (seed % 3) + fraction(seed, 11);
        }
        return 12 + (seed % 23) + fraction(seed, 13);
    }
}
