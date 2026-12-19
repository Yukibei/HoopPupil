package hoop.ballshow.dashboard.service.support;

import hoop.ballshow.basketball.match.domain.BballMatch;
import hoop.ballshow.basketball.match.mapper.BballMatchMapper;
import hoop.ballshow.basketball.player.domain.BballTeam;
import hoop.ballshow.basketball.player.mapper.BballTeamMapper;
import org.apache.commons.lang3.StringUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

/**
 * NBA 今日赛程持久化支持类。
 */
@Component
public class NbaSchedulePersistenceSupport
{
    private static final Logger log = LoggerFactory.getLogger(NbaSchedulePersistenceSupport.class);
    private static final String SYSTEM_OPERATOR = "system";

    private final BballMatchMapper matchMapper;
    private final BballTeamMapper teamMapper;
    private final TransactionTemplate transactionTemplate;
    private final NbaScheduleValueSupport valueSupport = new NbaScheduleValueSupport();

    public NbaSchedulePersistenceSupport(
        BballMatchMapper matchMapper,
        BballTeamMapper teamMapper,
        TransactionTemplate transactionTemplate)
    {
        this.matchMapper = matchMapper;
        this.teamMapper = teamMapper;
        this.transactionTemplate = transactionTemplate;
    }

    public List<Map<String, Object>> resolveTodaySchedule(Supplier<List<Map<String, Object>>> remoteLoader)
    {
        List<BballMatch> databaseMatches = loadTodayMatches();
        if (!databaseMatches.isEmpty() && databaseMatches.stream().allMatch(this::isFinishedMatch))
        {
            return buildDatabaseSchedule(databaseMatches);
        }

        try
        {
            List<Map<String, Object>> remoteMatches = remoteLoader.get();
            if (remoteMatches == null || remoteMatches.isEmpty())
            {
                return databaseMatches.isEmpty() ? Collections.emptyList() : buildDatabaseSchedule(databaseMatches);
            }
            persistRemoteMatches(remoteMatches);
            return remoteMatches;
        }
        catch (Exception e)
        {
            log.warn("获取远端 NBA 赛程失败，降级返回数据库数据: {}", e.getMessage());
            return databaseMatches.isEmpty() ? Collections.emptyList() : buildDatabaseSchedule(databaseMatches);
        }
    }

    public List<Map<String, Object>> refreshTodaySchedule(Supplier<List<Map<String, Object>>> remoteLoader)
    {
        try
        {
            List<Map<String, Object>> remoteMatches = remoteLoader.get();
            if (remoteMatches == null || remoteMatches.isEmpty())
            {
                return buildDatabaseSchedule(loadTodayMatches());
            }
            persistRemoteMatches(remoteMatches);
            return remoteMatches;
        }
        catch (Exception e)
        {
            log.warn("强制刷新 NBA 今日赛程失败，降级返回数据库数据: {}", e.getMessage());
            List<BballMatch> databaseMatches = loadTodayMatches();
            return databaseMatches.isEmpty() ? Collections.emptyList() : buildDatabaseSchedule(databaseMatches);
        }
    }

    /**
     * 按指定日期同步赛程（用于凌晨回补前一日数据）。
     * @param date 日期字符串 YYYY-MM-DD
     * @param remoteLoader 远端加载器（传入 date 参数）
     */
    public List<Map<String, Object>> refreshScheduleByDate(String date, Supplier<List<Map<String, Object>>> remoteLoader)
    {
        try
        {
            List<Map<String, Object>> remoteMatches = remoteLoader.get();
            if (remoteMatches == null || remoteMatches.isEmpty())
            {
                log.info("NBA 按日期同步 date={} 无远端数据", date);
                return Collections.emptyList();
            }
            persistRemoteMatches(remoteMatches);
            log.info("NBA 按日期同步 date={} 完成，共 {} 场", date, remoteMatches.size());
            return remoteMatches;
        }
        catch (Exception e)
        {
            log.warn("NBA 按日期同步 date={} 失败: {}", date, e.getMessage());
            return Collections.emptyList();
        }
    }

    public NbaScheduleStatusSnapshot getTodayScheduleStatus()
    {
        List<BballMatch> matches = loadTodayMatches();
        NbaScheduleStatusSnapshot snapshot = new NbaScheduleStatusSnapshot();
        snapshot.setScheduleDate(LocalDate.now().toString());
        snapshot.setTotalMatches(matches.size());
        snapshot.setScheduledCount(countMatchesByStatus(matches, "scheduled"));
        snapshot.setLiveCount(countMatchesByStatus(matches, "live"));
        snapshot.setFinishedCount(countMatchesByStatus(matches, "finished"));
        snapshot.setAllFinished(!matches.isEmpty() && snapshot.getFinishedCount() == matches.size());
        snapshot.setLatestMatchTime(resolveLatestMatchTime(matches));
        return snapshot;
    }

    private void persistRemoteMatches(List<Map<String, Object>> remoteMatches)
    {
        try
        {
            transactionTemplate.execute(status -> {
                for (Map<String, Object> remoteMatch : remoteMatches)
                {
                    upsertRemoteMatch(remoteMatch);
                }
                return null;
            });
        }
        catch (Exception e)
        {
            log.warn("同步 NBA 赛程到数据库失败，继续返回远端结果: {}", e.getMessage());
        }
    }

    private int countMatchesByStatus(List<BballMatch> matches, String status)
    {
        int count = 0;
        for (BballMatch match : matches)
        {
            if (status.equals(valueSupport.toDashboardStatus(match.getStatus())))
            {
                count++;
            }
        }
        return count;
    }

    private String resolveLatestMatchTime(List<BballMatch> matches)
    {
        if (matches.isEmpty())
        {
            return null;
        }
        Date latest = null;
        for (BballMatch match : matches)
        {
            if (match.getMatchDate() == null)
            {
                continue;
            }
            if (latest == null || match.getMatchDate().after(latest))
            {
                latest = match.getMatchDate();
            }
        }
        return valueSupport.formatMatchTime(latest);
    }

    private List<BballMatch> loadTodayMatches()
    {
        BballMatch query = new BballMatch();
        query.setMatchDateStr(LocalDate.now().toString());
        List<BballMatch> matches = matchMapper.selectBballMatchList(query);
        if (matches == null || matches.isEmpty())
        {
            return Collections.emptyList();
        }
        List<BballMatch> result = new ArrayList<>(matches);
        result.sort(Comparator.comparing(BballMatch::getMatchDate, Comparator.nullsLast(Comparator.<Date>naturalOrder())));
        return result;
    }

    private boolean isFinishedMatch(BballMatch match)
    {
        return "2".equals(match.getStatus()) || "finished".equalsIgnoreCase(match.getStatus());
    }

    private List<Map<String, Object>> buildDatabaseSchedule(List<BballMatch> matches)
    {
        List<Map<String, Object>> result = new ArrayList<>(matches.size());
        Map<Long, String> teamNameCache = new HashMap<Long, String>();
        for (BballMatch match : matches)
        {
            result.add(buildDashboardMatch(match, teamNameCache));
        }
        return result;
    }

    private Map<String, Object> buildDashboardMatch(BballMatch match, Map<Long, String> teamNameCache)
    {
        String gameId = StringUtils.defaultIfBlank(match.getNbaGameId(), match.getMatchId() == null ? null : String.valueOf(match.getMatchId()));
        String homeTeam = resolveTeamName(match.getHomeTeamId(), match.getMatchName(), true, teamNameCache);
        String awayTeam = resolveTeamName(match.getAwayTeamId(), match.getMatchName(), false, teamNameCache);
        String gameTime = valueSupport.formatMatchTime(match.getMatchDate());

        Map<String, Object> item = new LinkedHashMap<String, Object>();
        item.put("id", gameId);
        item.put("gameId", gameId);
        item.put("homeTeam", homeTeam);
        item.put("homeTeamName", homeTeam);
        item.put("awayTeam", awayTeam);
        item.put("awayTeamName", awayTeam);
        item.put("homeTeamId", match.getHomeTeamId());
        item.put("awayTeamId", match.getAwayTeamId());
        item.put("homeScore", match.getHomeScore());
        item.put("awayScore", match.getAwayScore());
        item.put("status", valueSupport.toDashboardStatus(match.getStatus()));
        item.put("gameTime", gameTime);
        item.put("startTime", gameTime);
        item.put("time", gameTime);
        return item;
    }

    private String resolveTeamName(Long teamId, String matchName, boolean homeTeam, Map<Long, String> teamNameCache)
    {
        if (teamId != null)
        {
            String cached = teamNameCache.get(teamId);
            if (StringUtils.isNotBlank(cached))
            {
                return cached;
            }
            BballTeam team = teamMapper.selectBballTeamByTeamId(teamId);
            if (team != null && StringUtils.isNotBlank(team.getTeamName()))
            {
                teamNameCache.put(teamId, team.getTeamName());
                return team.getTeamName();
            }
        }
        String[] pair = splitMatchName(matchName);
        if (pair != null)
        {
            return homeTeam ? pair[0] : pair[1];
        }
        return homeTeam ? "主队" : "客队";
    }

    private String[] splitMatchName(String matchName)
    {
        if (StringUtils.isBlank(matchName))
        {
            return null;
        }
        int index = matchName.indexOf(" vs ");
        if (index < 0)
        {
            index = matchName.indexOf(" VS ");
        }
        if (index < 0)
        {
            return null;
        }
        String homeTeam = matchName.substring(0, index).trim();
        String awayTeam = matchName.substring(index + 4).trim();
        return StringUtils.isAnyBlank(homeTeam, awayTeam) ? null : new String[] {homeTeam, awayTeam};
    }

    private void upsertRemoteMatch(Map<String, Object> remoteMatch)
    {
        String gameId = valueSupport.asString(remoteMatch.get("gameId"));
        if (StringUtils.isBlank(gameId) || StringUtils.startsWithIgnoreCase(gameId, "MOCK"))
        {
            return;
        }

        BballMatch match = matchMapper.selectBballMatchByNbaGameId(gameId);
        boolean isNew = match == null;
        if (isNew)
        {
            match = new BballMatch();
            match.setNbaGameId(gameId);
            match.setMatchType("联赛");
            match.setSeason(valueSupport.resolveCurrentSeason());
            match.setCreateBy(SYSTEM_OPERATOR);
        }

        String homeTeam = valueSupport.firstNonBlank(
            valueSupport.asString(remoteMatch.get("homeTeam")),
            valueSupport.asString(remoteMatch.get("homeTeamName"))
        );
        String awayTeam = valueSupport.firstNonBlank(
            valueSupport.asString(remoteMatch.get("awayTeam")),
            valueSupport.asString(remoteMatch.get("awayTeamName"))
        );
        if (StringUtils.isNotBlank(homeTeam) || StringUtils.isNotBlank(awayTeam))
        {
            match.setMatchName(StringUtils.defaultString(homeTeam) + " vs " + StringUtils.defaultString(awayTeam));
        }

        applyMatchFields(match, remoteMatch);
        if (isNew)
        {
            matchMapper.insertBballMatch(match);
            return;
        }
        match.setUpdateBy(SYSTEM_OPERATOR);
        matchMapper.updateBballMatch(match);
    }

    private void applyMatchFields(BballMatch match, Map<String, Object> remoteMatch)
    {
        Long homeTeamId = valueSupport.toLong(remoteMatch.get("homeTeamId"));
        if (homeTeamId != null)
        {
            match.setHomeTeamId(homeTeamId);
        }
        Long awayTeamId = valueSupport.toLong(remoteMatch.get("awayTeamId"));
        if (awayTeamId != null)
        {
            match.setAwayTeamId(awayTeamId);
        }
        Long homeScore = valueSupport.toLong(remoteMatch.get("homeScore"));
        if (homeScore != null)
        {
            match.setHomeScore(homeScore);
        }
        Long awayScore = valueSupport.toLong(remoteMatch.get("awayScore"));
        if (awayScore != null)
        {
            match.setAwayScore(awayScore);
        }
        match.setStatus(valueSupport.toDatabaseStatus(valueSupport.asString(remoteMatch.get("status"))));
        Date matchDate = valueSupport.extractMatchDate(remoteMatch);
        if (matchDate != null)
        {
            match.setMatchDate(matchDate);
        }
    }
}
