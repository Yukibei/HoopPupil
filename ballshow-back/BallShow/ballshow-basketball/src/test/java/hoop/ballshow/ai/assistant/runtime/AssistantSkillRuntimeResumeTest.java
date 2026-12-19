package hoop.ballshow.ai.assistant.runtime;

import hoop.ballshow.ai.assistant.dto.AssistantChatRequest;
import hoop.ballshow.ai.assistant.memory.AssistantMemoryService;
import hoop.ballshow.ai.client.LlmClient;
import hoop.ballshow.ai.client.LlmClientFactory;
import hoop.ballshow.ai.client.tools.LlmChatMessage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AssistantSkillRuntimeResumeTest
{
    @Mock private LlmClientFactory clientFactory;
    @Mock private LlmClient client;
    @Mock private AssistantToolRegistry tools;
    @Mock private AssistantMemoryService memories;
    @Mock private AssistantToolConfirmationService confirmations;
    @InjectMocks private AssistantSkillRuntime runtime;

    @Test
    void stoppedRunClosesItsPendingConfirmationProposal()
    {
        AssistantToolTrace proposal = trace("generate_player_report", "等待确认", "{}");
        proposal.status = "confirmation_required";
        proposal.confirmationId = "confirm-a";
        when(confirmations.cancelPending("confirm-a", 10L, 30L)).thenReturn(1);

        runtime.cancelPendingProposals(context(Collections.emptySet()), Collections.singletonList(proposal));

        assertTrue("stopped".equals(proposal.status));
        assertTrue("CANCELLED".equals(proposal.confirmationStatus));
        verify(confirmations).cancelPending("confirm-a", 10L, 30L);
    }

    @Test
    void continuationContextIncludesOnlyStillPermittedCompletedTools()
    {
        when(clientFactory.getClient()).thenReturn(client);
        when(client.complete(anyList(), anyList())).thenReturn(LlmChatMessage.text("assistant", "继续完成"));
        when(client.getModelName()).thenReturn("qwen-plus");
        when(memories.list(10L)).thenReturn(Collections.emptyList());

        AssistantToolTrace permitted = trace("search_players", "完成球员检索", "player-7");
        AssistantToolTrace forbidden = trace("read_player_statistics", "不得注入", "private-result");
        AssistantRunContext context = context(Collections.singleton("basketball:player:list"));

        runtime.respond(context, request(), Collections.emptyList(), 21L, new ArrayList<>(),
            Arrays.asList(permitted, forbidden));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<LlmChatMessage>> captured = ArgumentCaptor.forClass(List.class);
        verify(client).complete(captured.capture(), anyList());
        String prompt = captured.getValue().stream().map(message -> message.content == null ? "" : message.content)
            .collect(Collectors.joining("\n"));
        assertTrue(prompt.contains("player-7"));
        assertTrue(!prompt.contains("private-result"));
        assertTrue(!prompt.contains("不得注入"));
    }

    @Test
    void completedToolIsReusedWhenArgumentKeyOrderChanges()
    {
        when(clientFactory.getClient()).thenReturn(client);
        when(client.getModelName()).thenReturn("qwen-plus");
        when(memories.list(10L)).thenReturn(Collections.emptyList());
        when(client.complete(anyList(), anyList())).thenReturn(
            toolCallResponse("{\"season\":\"2024\",\"playerId\":7}"),
            LlmChatMessage.text("assistant", "已基于已完成步骤继续"));
        AssistantRunContext context = context(new java.util.HashSet<>(Arrays.asList(
            "basketball:player:query", "basketball:stats:query")));
        AssistantToolCatalog.Definition definition = AssistantToolCatalog.TOOLS.stream()
            .filter(tool -> "read_player_statistics".equals(tool.name)).findFirst().get();
        AssistantToolArguments arguments = new AssistantToolArguments();
        arguments.playerId = 7L;
        arguments.season = "2024";
        when(tools.resolve("read_player_statistics", context)).thenReturn(definition);
        when(tools.parse("{\"season\":\"2024\",\"playerId\":7}", definition)).thenReturn(arguments);

        AssistantToolTrace completed = trace("read_player_statistics", "已读取统计", "{\"points\":10}");
        completed.argumentsJson = "{\"playerId\":7,\"season\":\"2024\"}";
        List<AssistantToolTrace> newTraces = new ArrayList<>();

        runtime.respond(context, request(), Collections.emptyList(), 21L, newTraces,
            Collections.singletonList(completed));

        verify(tools, never()).execute(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any(),
            org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.anyString(),
            org.mockito.ArgumentMatchers.any());
        assertTrue(newTraces.get(0).resultJson.contains("points"));
        assertTrue(newTraces.get(0).summary.contains("复用"));
    }

    private AssistantRunContext context(java.util.Set<String> permissions)
    {
        return new AssistantRunContext(10L, 30L, permissions, new AtomicBoolean(), trace -> { }, () -> { });
    }

    private AssistantChatRequest request()
    {
        AssistantChatRequest request = new AssistantChatRequest();
        request.setContent("继续查询");
        return request;
    }

    private AssistantToolTrace trace(String name, String summary, String result)
    {
        AssistantToolTrace trace = new AssistantToolTrace();
        trace.name = name;
        trace.status = "done";
        trace.argumentsJson = "{}";
        trace.summary = summary;
        trace.resultJson = result;
        return trace;
    }

    private LlmChatMessage toolCallResponse(String arguments)
    {
        LlmChatMessage response = new LlmChatMessage();
        response.role = "assistant";
        response.toolCalls = Collections.singletonList(toolCall("read_player_statistics", arguments));
        return response;
    }

    private LlmChatMessage.ToolCall toolCall(String name, String arguments)
    {
        LlmChatMessage.ToolCall call = new LlmChatMessage.ToolCall();
        call.id = "call-1";
        call.function = new LlmChatMessage.Function();
        call.function.name = name;
        call.function.arguments = arguments;
        return call;
    }
}
