package hoop.ballshow.basketball.match.service.impl;

import hoop.ballshow.basketball.match.mapper.BballPlayerStatsMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballPlayerStatsServiceImplTest
{
    @Mock
    private BballPlayerStatsMapper bballPlayerStatsMapper;

    @InjectMocks
    private BballPlayerStatsServiceImpl service;

    @Test
    void selectLeaderboardSnapshot_shouldReturnEmptySnapshotWhenNoSeasonExists()
    {
        when(bballPlayerStatsMapper.selectLatestSeason()).thenReturn(null);
        when(bballPlayerStatsMapper.countAllStats()).thenReturn(0L);

        Map<String, Object> snapshot = service.selectLeaderboardSnapshot(null);

        assertEquals("", snapshot.get("latestSeason"));
        assertEquals(0L, snapshot.get("statCount"));
        assertTrue(((Map<?, ?>) snapshot.get("leaderboards")).containsKey("seasonAverage"));
        assertTrue(((Map<?, ?>) snapshot.get("leaderboards")).containsKey("singleGame"));
    }

    @Test
    void selectLeaderboardSnapshot_shouldMapRealtimeRowsIntoPayload()
    {
        when(bballPlayerStatsMapper.selectLatestSeason()).thenReturn("2025-2026");
        when(bballPlayerStatsMapper.countAllStats()).thenReturn(128L);
        when(bballPlayerStatsMapper.countDistinctPlayersBySeason("2025-2026")).thenReturn(42L);
        when(bballPlayerStatsMapper.countStatsBySeason("2025-2026")).thenReturn(86L);

        when(bballPlayerStatsMapper.selectSeasonAverageLeaderboard("2025-2026", "points", 10)).thenReturn(Arrays.asList(createRow(1L, "卢卡·东契奇", 31.2, 12, 0L)));
        when(bballPlayerStatsMapper.selectSingleGameLeaderboard("2025-2026", "points", 10)).thenReturn(Arrays.asList(createRow(1L, "卢卡·东契奇", 52.0, 0, 9001L)));

        for (String metric : Arrays.asList("rebounds", "assists", "steals", "blocks"))
        {
            when(bballPlayerStatsMapper.selectSeasonAverageLeaderboard("2025-2026", metric, 10)).thenReturn(Collections.emptyList());
            when(bballPlayerStatsMapper.selectSingleGameLeaderboard("2025-2026", metric, 10)).thenReturn(Collections.emptyList());
        }

        Map<String, Object> snapshot = service.selectLeaderboardSnapshot(10);

        assertEquals("2025-2026", snapshot.get("latestSeason"));
        assertEquals(42L, snapshot.get("playerCount"));
        assertEquals(128L, snapshot.get("statCount"));
        assertEquals(86L, snapshot.get("seasonStatCount"));
        assertEquals("基于 2025-2026 赛季 86 场样本，覆盖 42 名球员", snapshot.get("coverageText"));

        Map<?, ?> leaderboards = (Map<?, ?>) snapshot.get("leaderboards");
        Map<?, ?> seasonAverage = (Map<?, ?>) leaderboards.get("seasonAverage");
        Map<?, ?> singleGame = (Map<?, ?>) leaderboards.get("singleGame");
        List<?> seasonPoints = (List<?>) seasonAverage.get("points");
        List<?> singlePoints = (List<?>) singleGame.get("points");

        assertEquals(1, seasonPoints.size());
        assertEquals(1, singlePoints.size());
        assertEquals(1, ((Map<?, ?>) seasonPoints.get(0)).get("rank"));
        assertEquals("卢卡·东契奇", ((Map<?, ?>) seasonPoints.get(0)).get("playerName"));
        assertEquals(31.2, ((Map<?, ?>) seasonPoints.get(0)).get("metricValue"));
        assertEquals(12, ((Map<?, ?>) seasonPoints.get(0)).get("sampleCount"));
        assertEquals(9001L, ((Map<?, ?>) singlePoints.get(0)).get("matchId"));
    }

    private Map<String, Object> createRow(Long playerId, String playerName, Double metricValue, Integer sampleCount, Long matchId)
    {
        Map<String, Object> row = new HashMap<>();
        row.put("playerId", playerId);
        row.put("playerName", playerName);
        row.put("teamId", 10L);
        row.put("teamName", "独行侠");
        row.put("avatarUrl", "/avatars/luka.png");
        row.put("position", "PG");
        row.put("season", "2025-2026");
        row.put("metricValue", metricValue);
        row.put("sampleCount", sampleCount);
        row.put("matchId", matchId);
        return row;
    }
}
