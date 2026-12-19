package hoop.ballshow.basketball.match.service.impl;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import hoop.ballshow.common.utils.DateUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import hoop.ballshow.basketball.match.mapper.BballPlayerStatsMapper;
import hoop.ballshow.basketball.match.domain.BballPlayerStats;
import hoop.ballshow.basketball.match.domain.PlayerSeasonAvgVO;
import hoop.ballshow.basketball.match.service.IBballPlayerStatsService;

/**
 * 球员技术统计Service业务层处理
 *
 * @author yuki
 * @date 2026-03-03
 */
@Service
public class BballPlayerStatsServiceImpl implements IBballPlayerStatsService
{
    private static final List<String> LEADERBOARD_METRICS = Arrays.asList("points", "rebounds", "assists", "steals", "blocks");

    @Autowired
    private BballPlayerStatsMapper bballPlayerStatsMapper;

    @Override
    public BballPlayerStats selectBballPlayerStatsByStatId(Long statId)
    {
        return bballPlayerStatsMapper.selectBballPlayerStatsByStatId(statId);
    }

    @Override
    public List<BballPlayerStats> selectBballPlayerStatsList(BballPlayerStats bballPlayerStats)
    {
        return bballPlayerStatsMapper.selectBballPlayerStatsList(bballPlayerStats);
    }

    @Override
    public int insertBballPlayerStats(BballPlayerStats bballPlayerStats)
    {
        bballPlayerStats.setCreateTime(DateUtils.getNowDate());
        return bballPlayerStatsMapper.insertBballPlayerStats(bballPlayerStats);
    }

    @Override
    public int updateBballPlayerStats(BballPlayerStats bballPlayerStats)
    {
        bballPlayerStats.setUpdateTime(DateUtils.getNowDate());
        return bballPlayerStatsMapper.updateBballPlayerStats(bballPlayerStats);
    }

    @Override
    public int deleteBballPlayerStatsByStatIds(Long[] statIds)
    {
        return bballPlayerStatsMapper.deleteBballPlayerStatsByStatIds(statIds);
    }

    @Override
    public int deleteBballPlayerStatsByStatId(Long statId)
    {
        return bballPlayerStatsMapper.deleteBballPlayerStatsByStatId(statId);
    }

    @Override
    public List<PlayerSeasonAvgVO> selectSeasonAvgByPlayerId(Long playerId)
    {
        return bballPlayerStatsMapper.selectSeasonAvgByPlayerId(playerId);
    }

    @Override
    public Map<String, Object> selectLeaderboardSnapshot(Integer topLimit)
    {
        int normalizedTopLimit = normalizeTopLimit(topLimit);
        String latestSeason = bballPlayerStatsMapper.selectLatestSeason();
        long totalStats = safeLong(bballPlayerStatsMapper.countAllStats());

        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("latestSeason", latestSeason == null ? "" : latestSeason);
        snapshot.put("playerCount", 0L);
        snapshot.put("statCount", totalStats);
        snapshot.put("seasonStatCount", 0L);
        snapshot.put("coverageText", "暂无比赛样本，等待同步后刷新。");

        Map<String, Object> leaderboards = createEmptyLeaderboards();
        if (latestSeason == null || latestSeason.trim().isEmpty())
        {
            snapshot.put("leaderboards", leaderboards);
            return snapshot;
        }

        Map<String, Object> seasonAverage = new LinkedHashMap<>();
        Map<String, Object> singleGame = new LinkedHashMap<>();
        for (String metricKey : LEADERBOARD_METRICS)
        {
            seasonAverage.put(metricKey, buildSeasonAverageLeaderboard(latestSeason, metricKey, normalizedTopLimit));
            singleGame.put(metricKey, buildSingleGameLeaderboard(latestSeason, metricKey, normalizedTopLimit));
        }
        leaderboards.put("seasonAverage", seasonAverage);
        leaderboards.put("singleGame", singleGame);

        long playerCount = safeLong(bballPlayerStatsMapper.countDistinctPlayersBySeason(latestSeason));
        long seasonStatCount = safeLong(bballPlayerStatsMapper.countStatsBySeason(latestSeason));

        snapshot.put("playerCount", playerCount);
        snapshot.put("seasonStatCount", seasonStatCount);
        snapshot.put("coverageText", String.format("基于 %s 赛季 %d 场样本，覆盖 %d 名球员", latestSeason, seasonStatCount, playerCount));
        snapshot.put("leaderboards", leaderboards);
        return snapshot;
    }

    private Map<String, Object> createEmptyLeaderboards()
    {
        Map<String, Object> leaderboards = new LinkedHashMap<>();
        leaderboards.put("seasonAverage", createEmptyModeLeaderboard());
        leaderboards.put("singleGame", createEmptyModeLeaderboard());
        return leaderboards;
    }

    private Map<String, Object> createEmptyModeLeaderboard()
    {
        Map<String, Object> modeLeaderboard = new LinkedHashMap<>();
        for (String metricKey : LEADERBOARD_METRICS)
        {
            modeLeaderboard.put(metricKey, Collections.emptyList());
        }
        return modeLeaderboard;
    }

    private List<Map<String, Object>> buildSeasonAverageLeaderboard(String season, String metricKey, int limit)
    {
        return toLeaderboardEntries(
            bballPlayerStatsMapper.selectSeasonAverageLeaderboard(season, metricKey, limit),
            true
        );
    }

    private List<Map<String, Object>> buildSingleGameLeaderboard(String season, String metricKey, int limit)
    {
        return toLeaderboardEntries(
            bballPlayerStatsMapper.selectSingleGameLeaderboard(season, metricKey, limit),
            false
        );
    }

    private List<Map<String, Object>> toLeaderboardEntries(List<Map<String, Object>> rows, boolean seasonAverage)
    {
        List<Map<String, Object>> entries = new ArrayList<>();
        if (rows == null || rows.isEmpty())
        {
            return entries;
        }

        for (int index = 0; index < rows.size(); index++)
        {
            Map<String, Object> row = rows.get(index);
            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("rank", index + 1);
            entry.put("playerId", row.get("playerId"));
            entry.put("playerName", row.get("playerName"));
            entry.put("teamId", row.get("teamId"));
            entry.put("teamName", row.get("teamName"));
            entry.put("avatarUrl", row.get("avatarUrl"));
            entry.put("position", row.get("position"));
            entry.put("season", row.get("season"));
            entry.put("matchId", seasonAverage ? "" : row.get("matchId"));
            entry.put("metricValue", row.get("metricValue"));
            entry.put("sampleCount", seasonAverage ? row.get("sampleCount") : 0);
            entries.add(entry);
        }
        return entries;
    }

    private long safeLong(Long value)
    {
        return value == null ? 0L : value;
    }

    private int normalizeTopLimit(Integer topLimit)
    {
        if (topLimit == null)
        {
            return 10;
        }
        return Math.max(1, Math.min(topLimit, 50));
    }
}
