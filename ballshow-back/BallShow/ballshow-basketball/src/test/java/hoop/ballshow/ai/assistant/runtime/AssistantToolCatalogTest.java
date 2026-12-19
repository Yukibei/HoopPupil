package hoop.ballshow.ai.assistant.runtime;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AssistantToolCatalogTest
{
    @Test
    void sideEffectsRequireConfirmation()
    {
        assertEquals(AssistantToolCatalog.Effect.CONFIRM_REQUIRED, effectOf("generate_player_report"));
        assertEquals(AssistantToolCatalog.Effect.CONFIRM_REQUIRED, effectOf("remember_preference"));
        assertEquals(AssistantToolCatalog.Effect.READ_ONLY, effectOf("read_player_statistics"));
        assertEquals(AssistantToolCatalog.Effect.READ_ONLY, effectOf("list_recent_video_tasks"));
    }

    @Test
    void statisticsRequireUniqueSearchMatch()
    {
        AssistantToolRegistry registry = new AssistantToolRegistry();
        AssistantToolArguments args = arguments();
        org.junit.jupiter.api.Assertions.assertThrows(hoop.ballshow.common.exception.ServiceException.class,
            () -> registry.validateEvidence("read_player_statistics", args,
                java.util.Collections.emptyList(), java.util.Collections.emptyList()));
        org.junit.jupiter.api.Assertions.assertThrows(hoop.ballshow.common.exception.ServiceException.class,
            () -> registry.validateEvidence("read_player_statistics", args,
                java.util.Collections.singletonList(trace("[]")), java.util.Collections.emptyList()));
        org.junit.jupiter.api.Assertions.assertThrows(hoop.ballshow.common.exception.ServiceException.class,
            () -> registry.validateEvidence("read_player_statistics", args,
                java.util.Collections.singletonList(trace("[{\"playerId\":8}]")), java.util.Collections.emptyList()));
        org.junit.jupiter.api.Assertions.assertThrows(hoop.ballshow.common.exception.ServiceException.class,
            () -> registry.validateEvidence("read_player_statistics", args,
                java.util.Collections.singletonList(trace("[{\"playerId\":7},{\"playerId\":8}]")),
                java.util.Collections.emptyList()));
    }

    @Test
    void reportRequiresMatchingCompletedStatistics()
    {
        AssistantToolRegistry registry = new AssistantToolRegistry();
        AssistantToolTrace search = trace("[{\"playerId\":7}]");
        AssistantToolTrace stats = trace("{\"player\":{\"playerId\":7},\"season\":\"2024\",\"statistics\":{\"games\":20}}");
        search.name = "search_players";
        stats.name = "read_player_statistics";
        stats.argumentsJson = "{\"playerId\":7,\"season\":\"2024\"}";
        java.util.List<AssistantToolTrace> evidence = java.util.Arrays.asList(search, stats);
        org.junit.jupiter.api.Assertions.assertDoesNotThrow(() -> registry.validateEvidence(
            "generate_player_report", arguments(), evidence, java.util.Collections.emptyList()));
        org.junit.jupiter.api.Assertions.assertThrows(hoop.ballshow.common.exception.ServiceException.class,
            () -> registry.validateEvidence("generate_player_report", arguments(),
                java.util.Collections.singletonList(search), java.util.Collections.emptyList()));
        AssistantToolTrace wrongSeason = trace("{\"player\":{\"playerId\":7},\"season\":\"2023\",\"statistics\":{\"games\":20}}");
        wrongSeason.name = "read_player_statistics";
        wrongSeason.argumentsJson = "{\"playerId\":7,\"season\":\"2023\"}";
        org.junit.jupiter.api.Assertions.assertThrows(hoop.ballshow.common.exception.ServiceException.class,
            () -> registry.validateEvidence("generate_player_report", arguments(),
                java.util.Arrays.asList(search, wrongSeason), java.util.Collections.emptyList()));
    }

    @Test
    void confirmationSummaryNamesTheVerifiedPlayerAndImpact()
    {
        AssistantToolRegistry registry = new AssistantToolRegistry();
        AssistantToolArguments args = arguments();
        args.focus = "1";
        AssistantToolTrace stats = trace("{\"player\":{\"playerId\":7,\"playerName\":\"李明\"},\"season\":\"2024\",\"statistics\":{\"games\":20}}");
        stats.name = "read_player_statistics";
        String summary = registry.confirmationSummary(AssistantToolCatalog.TOOLS.stream()
            .filter(tool -> "generate_player_report".equals(tool.name)).findFirst().get(), args,
            java.util.Collections.singletonList(stats), java.util.Collections.emptyList());
        org.junit.jupiter.api.Assertions.assertTrue(summary.contains("李明"));
        org.junit.jupiter.api.Assertions.assertTrue(summary.contains("2024"));
        org.junit.jupiter.api.Assertions.assertTrue(summary.contains("进攻"));
        org.junit.jupiter.api.Assertions.assertTrue(summary.contains("不会修改球员档案"));
    }

    @Test
    void rejectsUnsupportedReportFocusBeforeProposal()
    {
        AssistantToolRegistry registry = new AssistantToolRegistry();
        AssistantToolArguments args = arguments();
        args.focus = "9";
        org.junit.jupiter.api.Assertions.assertThrows(hoop.ballshow.common.exception.ServiceException.class,
            () -> registry.validateEvidence("generate_player_report", args,
                java.util.Collections.emptyList(), java.util.Collections.emptyList()));
    }

    @Test
    void readRejectsUnavailableSeason()
    {
        hoop.ballshow.ai.reports.PlayerEvidenceService service = new hoop.ballshow.ai.reports.PlayerEvidenceService();
        hoop.ballshow.basketball.player.mapper.BballPlayerMapper players =
            org.mockito.Mockito.mock(hoop.ballshow.basketball.player.mapper.BballPlayerMapper.class);
        hoop.ballshow.basketball.match.service.IBballPlayerStatsService stats =
            org.mockito.Mockito.mock(hoop.ballshow.basketball.match.service.IBballPlayerStatsService.class);
        org.springframework.test.util.ReflectionTestUtils.setField(service, "playerMapper", players);
        org.springframework.test.util.ReflectionTestUtils.setField(service, "statsService", stats);
        hoop.ballshow.basketball.player.domain.BballPlayer player = new hoop.ballshow.basketball.player.domain.BballPlayer();
        player.setPlayerId(7L);
        player.setDelFlag("0");
        org.mockito.Mockito.when(players.selectBballPlayerByPlayerId(7L)).thenReturn(player);
        org.mockito.Mockito.when(stats.selectSeasonAvgByPlayerId(7L))
            .thenReturn(java.util.Collections.<hoop.ballshow.basketball.match.domain.PlayerSeasonAvgVO>emptyList());
        org.junit.jupiter.api.Assertions.assertThrows(hoop.ballshow.common.exception.ServiceException.class,
            () -> service.read(7L, "2099"));
    }

    @Test
    void cancelledRememberRequestDoesNotSavePreference()
    {
        AssistantToolRegistry registry = new AssistantToolRegistry();
        AssistantRunRegistry runs = new AssistantRunRegistry();
        AssistantRunContext context = runs.open(10L, 20L, java.util.Collections.emptySet(), trace -> { });
        hoop.ballshow.ai.assistant.memory.AssistantMemoryService memories =
            org.mockito.Mockito.mock(hoop.ballshow.ai.assistant.memory.AssistantMemoryService.class);
        org.springframework.test.util.ReflectionTestUtils.setField(registry, "memoryService", memories);
        org.mockito.Mockito.when(memories.list(10L)).thenAnswer(invocation -> {
            runs.cancel(10L, 20L);
            return java.util.Collections.emptyList();
        });
        AssistantToolTrace trace = new AssistantToolTrace();
        trace.name = "remember_preference";
        AssistantToolArguments args = new AssistantToolArguments();
        args.title = "偏好";
        args.content = "回答时使用简体中文";

        try
        {
            org.junit.jupiter.api.Assertions.assertThrows(java.util.concurrent.CancellationException.class,
                () -> registry.execute(trace, args, context, "记住：回答时使用简体中文", 30L));
            org.mockito.Mockito.verify(memories, org.mockito.Mockito.never()).save(
                org.mockito.ArgumentMatchers.anyLong(), org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.any());
        }
        finally
        {
            context.close();
        }
    }

    private AssistantToolArguments arguments()
    {
        AssistantToolArguments args = new AssistantToolArguments();
        args.playerId = 7L;
        args.season = "2024";
        args.focus = "0";
        return args;
    }

    private AssistantToolTrace trace(String result)
    {
        AssistantToolTrace trace = new AssistantToolTrace();
        trace.name = "search_players";
        trace.status = "done";
        trace.argumentsJson = "{}";
        trace.resultJson = result;
        return trace;
    }

    private AssistantToolCatalog.Effect effectOf(String name)
    {
        return AssistantToolCatalog.TOOLS.stream().filter(tool -> name.equals(tool.name))
            .findFirst().orElseThrow(IllegalArgumentException::new).effect;
    }
}
