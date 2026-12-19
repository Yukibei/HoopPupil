package hoop.ballshow.dashboard.service.support;

import hoop.ballshow.basketball.match.domain.BballMatch;
import hoop.ballshow.basketball.match.mapper.BballMatchMapper;
import hoop.ballshow.basketball.player.domain.BballTeam;
import hoop.ballshow.basketball.player.mapper.BballTeamMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionTemplate;

import java.sql.Timestamp;
import java.util.Arrays;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NbaSchedulePersistenceSupportTest
{
    @Mock
    private BballMatchMapper matchMapper;

    @Mock
    private BballTeamMapper teamMapper;

    @Mock
    private TransactionTemplate transactionTemplate;

    private NbaSchedulePersistenceSupport support;

    @BeforeEach
    void setUp()
    {
        support = new NbaSchedulePersistenceSupport(matchMapper, teamMapper, transactionTemplate);
        lenient().doAnswer(invocation -> {
            TransactionCallback<?> callback = invocation.getArgument(0);
            return callback.doInTransaction(null);
        }).when(transactionTemplate).execute(any());
    }

    @Test
    void resolveTodaySchedule_shouldReturnDatabaseScheduleWhenAllMatchesFinished()
    {
        LocalDateTime now = LocalDateTime.now();
        List<BballMatch> matches = Arrays.asList(
            buildMatch(101L, "game-f-1", 1L, 2L, "2", 110L, 102L, now.withHour(8).withMinute(0)),
            buildMatch(102L, "game-f-2", 3L, 4L, "2", 98L, 95L, now.withHour(10).withMinute(30))
        );
        when(matchMapper.selectBballMatchList(any(BballMatch.class))).thenReturn(matches);
        when(teamMapper.selectBballTeamByTeamId(1L)).thenReturn(buildTeam(1L, "Lakers"));
        when(teamMapper.selectBballTeamByTeamId(2L)).thenReturn(buildTeam(2L, "Celtics"));
        when(teamMapper.selectBballTeamByTeamId(3L)).thenReturn(buildTeam(3L, "Warriors"));
        when(teamMapper.selectBballTeamByTeamId(4L)).thenReturn(buildTeam(4L, "Bulls"));
        Supplier<List<Map<String, Object>>> remoteLoader = mock(Supplier.class);

        List<Map<String, Object>> result = support.resolveTodaySchedule(remoteLoader);

        assertEquals(2, result.size());
        assertEquals("Lakers", result.get(0).get("homeTeam"));
        assertEquals("finished", result.get(0).get("status"));
        assertNotNull(result.get(0).get("gameTime"));

        ArgumentCaptor<BballMatch> queryCaptor = ArgumentCaptor.forClass(BballMatch.class);
        verify(matchMapper).selectBballMatchList(queryCaptor.capture());
        assertEquals(LocalDate.now().toString(), queryCaptor.getValue().getMatchDateStr());
        verifyNoInteractions(remoteLoader);
        verifyNoInteractions(transactionTemplate);
    }

    @Test
    void resolveTodaySchedule_shouldCallRemoteAndSyncWhenDatabaseContainsLiveMatch()
    {
        LocalDateTime now = LocalDateTime.now();
        when(matchMapper.selectBballMatchList(any(BballMatch.class)))
            .thenReturn(Collections.singletonList(buildMatch(201L, "game-live-db", 1L, 2L, "1", 88L, 81L, now)));

        Supplier<List<Map<String, Object>>> remoteLoader = mock(Supplier.class);
        List<Map<String, Object>> remoteMatches = Collections.singletonList(
            buildRemoteMatch("game-live-db", "Lakers", "Celtics", 1L, 2L, "live", 99L, 91L, now.plusMinutes(5))
        );
        when(remoteLoader.get()).thenReturn(remoteMatches);
        when(matchMapper.selectBballMatchByNbaGameId("game-live-db"))
            .thenReturn(buildMatch(201L, "game-live-db", 1L, 2L, "1", 88L, 81L, now));

        List<Map<String, Object>> result = support.resolveTodaySchedule(remoteLoader);

        assertEquals("game-live-db", result.get(0).get("gameId"));
        verify(remoteLoader).get();
        verify(transactionTemplate).execute(any());
        verify(matchMapper).updateBballMatch(argThat(match ->
            "1".equals(match.getStatus())
                && Long.valueOf(99L).equals(match.getHomeScore())
                && Long.valueOf(91L).equals(match.getAwayScore())
                && "Lakers vs Celtics".equals(match.getMatchName())
        ));
    }

    @Test
    void resolveTodaySchedule_shouldFallbackToDatabaseWhenRemoteLoaderFails()
    {
        LocalDateTime now = LocalDateTime.now();
        List<BballMatch> matches = Collections.singletonList(
            buildMatch(301L, "game-db-only", 7L, 8L, "0", null, null, now.withHour(19).withMinute(30))
        );
        when(matchMapper.selectBballMatchList(any(BballMatch.class))).thenReturn(matches);
        when(teamMapper.selectBballTeamByTeamId(7L)).thenReturn(buildTeam(7L, "Knicks"));
        when(teamMapper.selectBballTeamByTeamId(8L)).thenReturn(buildTeam(8L, "Heat"));
        Supplier<List<Map<String, Object>>> remoteLoader = mock(Supplier.class);
        when(remoteLoader.get()).thenThrow(new RuntimeException("python unavailable"));

        List<Map<String, Object>> result = support.resolveTodaySchedule(remoteLoader);

        assertEquals(1, result.size());
        assertEquals("Knicks", result.get(0).get("homeTeam"));
        assertEquals("scheduled", result.get(0).get("status"));
        verify(remoteLoader).get();
        verify(matchMapper, never()).insertBballMatch(any(BballMatch.class));
    }

    @Test
    void refreshTodaySchedule_shouldAlwaysCallRemoteAndPersist()
    {
        LocalDateTime now = LocalDateTime.now();
        Supplier<List<Map<String, Object>>> remoteLoader = mock(Supplier.class);
        List<Map<String, Object>> remoteMatches = Collections.singletonList(
            buildRemoteMatch("game-refresh-1", "Lakers", "Warriors", 1L, 3L, "scheduled", null, null, now.plusHours(2))
        );
        when(remoteLoader.get()).thenReturn(remoteMatches);
        when(matchMapper.selectBballMatchByNbaGameId("game-refresh-1")).thenReturn(null);

        List<Map<String, Object>> result = support.refreshTodaySchedule(remoteLoader);

        assertEquals(1, result.size());
        verify(remoteLoader).get();
        verify(transactionTemplate).execute(any());
        verify(matchMapper).insertBballMatch(argThat(match ->
            "game-refresh-1".equals(match.getNbaGameId())
                && "Lakers vs Warriors".equals(match.getMatchName())
        ));
    }

    @Test
    void getTodayScheduleStatus_shouldSummarizeMatchProgress() throws Exception
    {
        LocalDateTime now = LocalDateTime.now();
        when(matchMapper.selectBballMatchList(any(BballMatch.class))).thenReturn(Arrays.asList(
            buildMatch(401L, "game-scheduled", 1L, 2L, "0", null, null, now.plusHours(2)),
            buildMatch(402L, "game-live", 3L, 4L, "1", 80L, 77L, now.minusMinutes(15)),
            buildMatch(403L, "game-finished", 5L, 6L, "2", 112L, 108L, now.minusHours(3))
        ));

        Object status = support.getClass()
            .getMethod("getTodayScheduleStatus")
            .invoke(support);

        assertEquals(LocalDate.now().toString(), readProperty(status, "scheduleDate"));
        assertEquals(3, readProperty(status, "totalMatches"));
        assertEquals(1, readProperty(status, "scheduledCount"));
        assertEquals(1, readProperty(status, "liveCount"));
        assertEquals(1, readProperty(status, "finishedCount"));
        assertEquals(false, readProperty(status, "allFinished"));
    }

    private BballMatch buildMatch(
        Long matchId,
        String gameId,
        Long homeTeamId,
        Long awayTeamId,
        String status,
        Long homeScore,
        Long awayScore,
        LocalDateTime matchDate)
    {
        BballMatch match = new BballMatch();
        match.setMatchId(matchId);
        match.setNbaGameId(gameId);
        match.setHomeTeamId(homeTeamId);
        match.setAwayTeamId(awayTeamId);
        match.setStatus(status);
        match.setHomeScore(homeScore);
        match.setAwayScore(awayScore);
        match.setMatchDate(Timestamp.valueOf(matchDate));
        match.setMatchName("home vs away");
        return match;
    }

    private BballTeam buildTeam(Long teamId, String teamName)
    {
        BballTeam team = new BballTeam();
        team.setTeamId(teamId);
        team.setTeamName(teamName);
        return team;
    }

    private Map<String, Object> buildRemoteMatch(
        String gameId,
        String homeTeam,
        String awayTeam,
        Long homeTeamId,
        Long awayTeamId,
        String status,
        Long homeScore,
        Long awayScore,
        LocalDateTime gameTime)
    {
        Map<String, Object> match = new LinkedHashMap<>();
        match.put("gameId", gameId);
        match.put("homeTeam", homeTeam);
        match.put("awayTeam", awayTeam);
        match.put("homeTeamId", homeTeamId);
        match.put("awayTeamId", awayTeamId);
        match.put("status", status);
        match.put("homeScore", homeScore);
        match.put("awayScore", awayScore);
        match.put("gameTime", gameTime.toString());
        return match;
    }

    private Object readProperty(Object target, String propertyName) throws Exception
    {
        String getter = "get" + Character.toUpperCase(propertyName.charAt(0)) + propertyName.substring(1);
        return target.getClass().getMethod(getter).invoke(target);
    }
}
