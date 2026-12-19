package hoop.ballshow.ai.assistant.service.impl;

import hoop.ballshow.ai.assistant.agent.RestrictedAgentContextPlanner;
import hoop.ballshow.ai.assistant.agent.RestrictedDemoScenarioPlanner;
import hoop.ballshow.ai.assistant.agent.RestrictedAgentPlan;
import hoop.ballshow.ai.assistant.agent.guide.RestrictedGuideScenarioPlanner;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantSession;
import hoop.ballshow.ai.assistant.dto.AssistantChatReply;
import hoop.ballshow.ai.assistant.dto.AssistantChatRequest;
import hoop.ballshow.ai.assistant.mapper.BballAiAssistantMessageMapper;
import hoop.ballshow.ai.assistant.mapper.BballAiAssistantSessionMapper;
import hoop.ballshow.ai.assistant.runtime.AssistantRunContext;
import hoop.ballshow.ai.assistant.runtime.AssistantSkillRuntime;
import hoop.ballshow.ai.assistant.runtime.AssistantToolTrace;
import hoop.ballshow.ai.assistant.support.AiAssistantSchemaSupport;
import hoop.ballshow.common.exception.ServiceException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.CancellationException;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BballAiAssistantServiceImplTest
{
    @Mock private BballAiAssistantSessionMapper sessionMapper;
    @Mock private BballAiAssistantMessageMapper messageMapper;
    @Mock private AiAssistantSchemaSupport schemaSupport;
    @Mock private RestrictedDemoScenarioPlanner restrictedDemoScenarioPlanner;
    @Mock private RestrictedAgentContextPlanner restrictedAgentContextPlanner;
    @Mock private RestrictedGuideScenarioPlanner restrictedGuideScenarioPlanner;
    @Mock private AssistantSkillRuntime skillRuntime;
    @Mock private hoop.ballshow.ai.assistant.graph.ReportWorkflow reportWorkflow;
    @Mock private hoop.ballshow.ai.assistant.graph.PageWorkflow pages;
    @Mock private hoop.ballshow.ai.assistant.mapper.AssistantGraphMapper graphRuns;
    @InjectMocks private BballAiAssistantServiceImpl service;

    @Test
    void nativeRunPersistsPendingMessageBeforeToolsAndFinalResult()
    {
        prepareNativeSession();
        List<String> insertedStatuses = new ArrayList<>();
        AtomicLong ids = new AtomicLong(100);
        doAnswer(call -> {
            BballAiAssistantMessage message = call.getArgument(0);
            message.setMessageId(ids.incrementAndGet());
            insertedStatuses.add(message.getStreamStatus());
            return 1;
        }).when(messageMapper).insertMessage(any());
        when(skillRuntime.respond(any(), any(), anyList(), anyLong(), anyList(), anyList())).thenAnswer(call -> {
            AssistantRunContext context = call.getArgument(0);
            List<AssistantToolTrace> traces = call.getArgument(4);
            AssistantToolTrace trace = trace("done");
            traces.add(trace);
            context.emit(trace);
            return new AssistantSkillRuntime.Result("已查到真实赛季统计", "qwen-plus");
        });

        AssistantChatReply reply = service.chat(10L, request("查询球员数据"), context(10L, new AtomicBoolean()));

        assertEquals(java.util.Arrays.asList("done", "streaming"), insertedStatuses);
        assertEquals("done", reply.getAssistantMessage().getStreamStatus());
        assertEquals("qwen-plus", reply.getAssistantMessage().getModelName());
        assertTrue(reply.getAssistantMessage().getToolTraceJson().contains("read_player_statistics"));
        verify(messageMapper, times(2)).updateMessage(any());
        verify(sessionMapper).updateSession(any());
        verifyNoInteractions(restrictedAgentContextPlanner, restrictedDemoScenarioPlanner, restrictedGuideScenarioPlanner);
    }

    @Test
    void failedRunKeepsToolEvidenceAndMarksMessageFailed()
    {
        prepareNativeSession();
        when(skillRuntime.respond(any(), any(), anyList(), nullable(Long.class), anyList(), anyList())).thenAnswer(call -> {
            List<AssistantToolTrace> traces = call.getArgument(4);
            traces.add(trace("failed"));
            throw new ServiceException("当前模型未配置");
        });

        ServiceException error = assertThrows(ServiceException.class,
            () -> service.chat(10L, request("查询球员数据"), context(10L, new AtomicBoolean())));

        assertEquals("当前模型未配置", error.getMessage());
        org.mockito.ArgumentCaptor<BballAiAssistantMessage> saved =
            org.mockito.ArgumentCaptor.forClass(BballAiAssistantMessage.class);
        verify(messageMapper).updateMessage(saved.capture());
        assertEquals("failed", saved.getValue().getStreamStatus());
        assertTrue(saved.getValue().getToolTraceJson().contains("tool-1"));
    }

    @Test
    void cancelledRunKeepsTraceAndNeverReturnsSuccessfulReply()
    {
        prepareNativeSession();
        AtomicBoolean cancelled = new AtomicBoolean();
        when(skillRuntime.respond(any(), any(), anyList(), nullable(Long.class), anyList(), anyList())).thenAnswer(call -> {
            List<AssistantToolTrace> traces = call.getArgument(4);
            traces.add(trace("stopped"));
            cancelled.set(true);
            throw new CancellationException("停止");
        });

        assertThrows(CancellationException.class,
            () -> service.chat(10L, request("生成球员数据解读"), context(10L, cancelled)));

        org.mockito.ArgumentCaptor<BballAiAssistantMessage> saved =
            org.mockito.ArgumentCaptor.forClass(BballAiAssistantMessage.class);
        verify(messageMapper).updateMessage(saved.capture());
        assertEquals("stopped", saved.getValue().getStreamStatus());
        assertEquals("任务已停止", saved.getValue().getErrorMessage());
    }

    @Test
    void rejectsForeignExecutionContextBeforeWritingMessages()
    {
        assertThrows(ServiceException.class,
            () -> service.chat(10L, request("查询数据"), context(20L, new AtomicBoolean())));
        verifyNoInteractions(messageMapper, skillRuntime);
    }

    @Test
    void explicitDemoStillUsesRestrictedGuideWhenEnabled()
    {
        ReflectionTestUtils.setField(service, "demoModeEnabled", true);
        when(sessionMapper.selectSessionById(88L)).thenReturn(session(10L));
        when(restrictedGuideScenarioPlanner.plan("演示智能检索")).thenReturn(
            RestrictedAgentPlan.of("search-demo", "检索演示", "接下来进入智能检索", Collections.emptyList()));

        AssistantChatReply reply = service.chat(10L, request("演示智能检索"), context(10L, new AtomicBoolean()));

        assertEquals("search-demo", reply.getSceneKey());
        verifyNoInteractions(skillRuntime);
        verify(messageMapper, times(2)).insertMessage(any());
    }

    @Test
    void listMessagesRejectsAnotherUsersSession()
    {
        when(sessionMapper.selectSessionById(88L)).thenReturn(session(20L));
        assertThrows(ServiceException.class, () -> service.listMessages(10L, 88L));
        verifyNoInteractions(messageMapper);
    }

    @Test
    void resumeRestoresOriginalRequestAndCompletedToolEvidence()
    {
        prepareNativeSession();
        AssistantChatRequest request = request("continue");
        request.setResumeMessageId(102L);
        when(messageMapper.selectMessagesBySessionId(88L)).thenReturn(java.util.Arrays.asList(
            message(101L, 10L, "user", "done", "original request", null),
            message(102L, 10L, "assistant", "failed", "", "[{\"name\":\"read_player_statistics\",\"status\":\"done\",\"argumentsJson\":\"{}\",\"resultJson\":\"{}\"}]")
        ));
        AtomicLong generatedIds = new AtomicLong(200L);
        doAnswer(call -> {
            ((BballAiAssistantMessage) call.getArgument(0)).setMessageId(generatedIds.incrementAndGet());
            return 1;
        }).when(messageMapper).insertMessage(any());
        when(skillRuntime.respond(any(), any(), anyList(), anyLong(), anyList(), anyList())).thenReturn(
            new AssistantSkillRuntime.Result("resumed", "qwen-plus"));

        service.chat(10L, request, context(10L, new AtomicBoolean()));

        org.mockito.ArgumentCaptor<AssistantChatRequest> restoredRequest =
            org.mockito.ArgumentCaptor.forClass(AssistantChatRequest.class);
        org.mockito.ArgumentCaptor<List<AssistantToolTrace>> restoredTraces =
            org.mockito.ArgumentCaptor.forClass(List.class);
        verify(skillRuntime).respond(any(), restoredRequest.capture(), anyList(), anyLong(), anyList(), restoredTraces.capture());
        assertEquals("original request", restoredRequest.getValue().getContent());
        assertEquals("done", restoredTraces.getValue().get(0).status);
        assertEquals("read_player_statistics", restoredTraces.getValue().get(0).name);
    }

    @Test
    void resumeRejectsMessageOwnedByAnotherUser()
    {
        prepareNativeSession();
        AssistantChatRequest request = request("continue");
        request.setResumeMessageId(102L);
        when(messageMapper.selectMessagesBySessionId(88L)).thenReturn(Collections.singletonList(
            message(102L, 20L, "assistant", "failed", "", "[]")));

        assertThrows(ServiceException.class, () -> service.chat(10L, request, context(10L, new AtomicBoolean())));

        verify(messageMapper, never()).insertMessage(any());
        verifyNoInteractions(skillRuntime);
    }

    @Test
    void resumeRejectsUncertainRunningToolTrace()
    {
        prepareNativeSession();
        AssistantChatRequest request = request("continue");
        request.setResumeMessageId(102L);
        when(messageMapper.selectMessagesBySessionId(88L)).thenReturn(java.util.Arrays.asList(
            message(101L, 10L, "user", "done", "original request", null),
            message(102L, 10L, "assistant", "streaming", "", "[{\"name\":\"create_report\",\"status\":\"running\"}]")
        ));

        assertThrows(ServiceException.class, () -> service.chat(10L, request, context(10L, new AtomicBoolean())));

        verify(messageMapper, never()).insertMessage(any());
        verifyNoInteractions(skillRuntime);
    }

    @Test
    void resumeRejectsInterruptedConfirmationBeforeReplayingBusinessTask()
    {
        prepareNativeSession();
        AssistantChatRequest request = request("continue");
        request.setResumeMessageId(102L);
        when(messageMapper.selectMessagesBySessionId(88L)).thenReturn(java.util.Arrays.asList(
            message(101L, 10L, "user", "done", "original request", null),
            message(102L, 10L, "assistant", "stopped", "",
                "[{\"name\":\"generate_player_report\",\"status\":\"interrupted\",\"confirmationStatus\":\"INTERRUPTED\"}]")
        ));

        assertThrows(ServiceException.class, () -> service.chat(10L, request, context(10L, new AtomicBoolean())));

        verify(messageMapper, never()).insertMessage(any());
        verifyNoInteractions(skillRuntime);
    }

    private void prepareNativeSession()
    {
        when(sessionMapper.selectSessionById(88L)).thenReturn(session(10L));
        when(messageMapper.selectRecentCompletedMessages(eq(88L), eq(10L), nullable(Long.class)))
            .thenReturn(Collections.emptyList());
    }

    private BballAiAssistantSession session(Long userId)
    {
        BballAiAssistantSession session = new BballAiAssistantSession();
        session.setSessionId(88L);
        session.setUserId(userId);
        session.setTitle("新对话");
        session.setAssistantCode("lobster-ai");
        return session;
    }

    private BballAiAssistantMessage message(Long messageId, Long userId, String role,
                                            String status, String content, String toolTraceJson)
    {
        BballAiAssistantMessage message = new BballAiAssistantMessage();
        message.setMessageId(messageId);
        message.setSessionId(88L);
        message.setUserId(userId);
        message.setRole(role);
        message.setStreamStatus(status);
        message.setContent(content);
        message.setToolTraceJson(toolTraceJson);
        return message;
    }

    private AssistantChatRequest request(String content)
    {
        AssistantChatRequest request = new AssistantChatRequest();
        request.setSessionId(88L);
        request.setContent(content);
        return request;
    }

    private AssistantRunContext context(Long userId, AtomicBoolean cancelled)
    {
        return new AssistantRunContext(userId, 88L, Collections.singleton("*:*:*"),
            cancelled, trace -> { }, () -> { });
    }

    private AssistantToolTrace trace(String status)
    {
        AssistantToolTrace trace = new AssistantToolTrace();
        trace.callId = "tool-1";
        trace.name = "read_player_statistics";
        trace.status = status;
        trace.resultJson = "{}";
        return trace;
    }
}
