package hoop.ballshow.dashboard.service.impl;

import hoop.ballshow.basketball.match.mapper.BballMatchMapper;
import hoop.ballshow.basketball.player.mapper.BballGalleryMapper;
import hoop.ballshow.basketball.player.mapper.BballPlayerMapper;
import hoop.ballshow.basketball.player.mapper.BballTeamMapper;
import hoop.ballshow.community.mapper.BballPostMapper;
import hoop.ballshow.dashboard.service.client.NbaScheduleRemoteClient;
import hoop.ballshow.dashboard.service.client.NbaStatsRemoteClient;
import hoop.ballshow.dashboard.vo.DashboardSummaryVO;
import hoop.ballshow.market.mapper.BballShoeTradeMapper;
import hoop.ballshow.reid.mapper.BballReidFeedbackMapper;
import hoop.ballshow.reid.mapper.BballReidTaskMapper;
import hoop.ballshow.reid.mapper.BballReidVideoTaskMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceImplTest
{
    @Mock
    private BballPlayerMapper playerMapper;

    @Mock
    private BballTeamMapper teamMapper;

    @Mock
    private BballMatchMapper matchMapper;

    @Mock
    private BballGalleryMapper galleryMapper;

    @Mock
    private BballReidTaskMapper reidTaskMapper;

    @Mock
    private BballPostMapper postMapper;

    @Mock
    private BballReidVideoTaskMapper videoTaskMapper;

    @Mock
    private BballReidFeedbackMapper feedbackMapper;

    @Mock
    private BballShoeTradeMapper shoeTradeMapper;

    @Mock
    private NbaStatsRemoteClient nbaStatsRemoteClient;

    @Mock
    private NbaScheduleRemoteClient nbaScheduleRemoteClient;

    @InjectMocks
    private DashboardServiceImpl service;

    @Test
    void getSummary_shouldIncludeTradeStatistics()
    {
        when(playerMapper.countAll()).thenReturn(10);
        when(teamMapper.countAll()).thenReturn(5);
        when(matchMapper.countAll()).thenReturn(20);
        when(galleryMapper.countAll()).thenReturn(100);
        when(reidTaskMapper.countToday()).thenReturn(3);
        when(reidTaskMapper.countAll()).thenReturn(30);
        when(postMapper.countAll()).thenReturn(8);
        when(reidTaskMapper.countTodayActiveUsers()).thenReturn(4);
        when(videoTaskMapper.countAll()).thenReturn(6);
        when(feedbackMapper.countAll()).thenReturn(2);
        when(reidTaskMapper.selectSuccessRate()).thenReturn(88);
        when(reidTaskMapper.selectAvgResponseTime()).thenReturn(120L);
        when(shoeTradeMapper.countAll()).thenReturn(12);
        when(shoeTradeMapper.countCompleted()).thenReturn(9);
        when(shoeTradeMapper.sumCompletedAmount()).thenReturn(999.5D);

        DashboardSummaryVO result = service.getSummary();

        assertEquals(12, result.getTradeCount());
        assertEquals(9, result.getCompletedTradeCount());
        assertEquals(999.5D, result.getTotalTradeAmount());
    }

    @Test
    void getTradeTrend_shouldDelegateToTradeMapper()
    {
        List<Map<String, Object>> trend = Collections.singletonList(Collections.singletonMap("trade_count", 3));
        when(shoeTradeMapper.selectTradeTrend(7)).thenReturn(trend);

        List<Map<String, Object>> result = service.getTradeTrend(7);

        assertEquals(trend, result);
    }

    @Test
    void getNbaStandings_shouldDelegateToRemoteClient()
    {
        Map<String, Object> standings = Collections.singletonMap("season", "2025-26");
        when(nbaStatsRemoteClient.fetchStandings("2025-26")).thenReturn(standings);

        Map<String, Object> result = service.getNbaStandings("2025-26");

        assertEquals(standings, result);
    }

    @Test
    void getNbaScheduleByDate_shouldDelegateToRemoteClient()
    {
        List<Map<String, Object>> schedule = Collections.singletonList(Collections.singletonMap("gameId", "0022600001"));
        when(nbaScheduleRemoteClient.fetchScheduleByDate("2026-04-13")).thenReturn(schedule);

        List<Map<String, Object>> result = service.getNbaScheduleByDate("2026-04-13");

        assertEquals(schedule, result);
    }
}
