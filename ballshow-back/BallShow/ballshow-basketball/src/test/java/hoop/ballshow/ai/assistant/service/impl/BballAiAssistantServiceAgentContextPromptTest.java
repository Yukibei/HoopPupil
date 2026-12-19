package hoop.ballshow.ai.assistant.service.impl;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext;
import hoop.ballshow.ai.assistant.dto.AssistantChatRequest;
import hoop.ballshow.ai.assistant.memory.AssistantMemoryService;
import hoop.ballshow.ai.assistant.runtime.AssistantRunContext;
import hoop.ballshow.ai.assistant.runtime.AssistantSkillRuntime;
import hoop.ballshow.ai.assistant.runtime.AssistantToolRegistry;
import hoop.ballshow.ai.assistant.runtime.AssistantToolTrace;
import hoop.ballshow.ai.client.LlmClient;
import hoop.ballshow.ai.client.LlmClientFactory;
import hoop.ballshow.ai.client.tools.LlmChatMessage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BballAiAssistantServiceAgentContextPromptTest
{
    @Mock private LlmClientFactory clientFactory;
    @Mock private LlmClient client;
    @Mock private AssistantToolRegistry tools;
    @Mock private AssistantMemoryService memories;
    @InjectMocks private AssistantSkillRuntime runtime;

    @Test
    void historyAndClientContextAreBackgroundInsteadOfFabricatedCurrentToolCalls()
    {
        when(clientFactory.getClient()).thenReturn(client);
        when(client.getModelName()).thenReturn("qwen-plus");
        when(memories.list(10L)).thenReturn(Collections.emptyList());
        AssistantToolTrace trace = new AssistantToolTrace();
        trace.callId = "old-call";
        trace.name = "search_players";
        trace.status = "done";
        trace.argumentsJson = "{}";
        trace.resultJson = "[]";
        BballAiAssistantMessage previous = new BballAiAssistantMessage();
        previous.setMessageId(1L);
        previous.setRole("assistant");
        previous.setContent("之前未找到匹配球员");
        previous.setStreamStatus("done");
        previous.setToolTraceJson(JSON.toJSONString(Collections.singletonList(trace)));
        AssistantChatRequest request = new AssistantChatRequest();
        request.setSessionId(88L);
        request.setContent("继续查询");
        AssistantAgentContext page = new AssistantAgentContext();
        page.setLastResult("未经服务端核实的页面结果");
        request.setAgentContext(page);
        AtomicReference<List<LlmChatMessage>> captured = new AtomicReference<>();
        when(client.complete(anyList(), anyList())).thenAnswer(call -> {
            List<LlmChatMessage> messages = call.getArgument(0);
            captured.set(new ArrayList<>(messages));
            return LlmChatMessage.text("assistant", "请确认要查询的球员");
        });
        AssistantRunContext context = new AssistantRunContext(10L, 88L,
            Collections.singleton("*:*:*"), new AtomicBoolean(), tool -> { }, () -> { });

        runtime.respond(context, request, Collections.singletonList(previous), 99L, new ArrayList<>());

        assertTrue(captured.get().stream().noneMatch(message ->
            "tool".equals(message.role) || message.toolCalls != null));
        assertTrue(captured.get().stream().anyMatch(message -> message.content.contains("本轮未重新执行")));
        assertTrue(captured.get().stream().anyMatch(message ->
            "user".equals(message.role) && message.content.contains("非执行凭证")));
        assertEquals(request.getContent(), captured.get().get(captured.get().size() - 1).content);
    }
}
