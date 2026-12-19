package hoop.ballshow.web.controller.ai;

import hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantSession;
import hoop.ballshow.ai.assistant.domain.AssistantToolConfirmation;
import hoop.ballshow.ai.assistant.runtime.AssistantRunRegistry;
import hoop.ballshow.ai.assistant.runtime.AssistantRunContext;
import hoop.ballshow.ai.assistant.runtime.AssistantToolConfirmationService;
import hoop.ballshow.ai.assistant.runtime.AssistantToolRegistry;
import hoop.ballshow.ai.assistant.mapper.BballAiAssistantMessageMapper;
import hoop.ballshow.ai.assistant.service.IBballAiAssistantService;
import hoop.ballshow.web.controller.ai.assistant.AssistantWorkspaceController;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anySet;

@ExtendWith(MockitoExtension.class)
class BballAssistantControllerSessionTest
{
    @Mock
    private IBballAiAssistantService assistantService;

    @InjectMocks
    private BballAssistantController controller;

    @Mock
    private AssistantRunRegistry runs;

    @Mock
    private AssistantToolConfirmationService confirmations;

    @Mock
    private AssistantToolRegistry tools;

    @Mock
    private BballAiAssistantMessageMapper messages;

    @InjectMocks
    private AssistantWorkspaceController workspaceController;

    @AfterEach
    void clearSecurityContext()
    {
        SecurityContextHolder.clearContext();
    }

    @Test
    void latestSession_shouldReturnServiceResult()
    {
        setLoginUser(10L, "lobster");
        BballAiAssistantSession session = buildSession(7L, "最新会话");
        when(assistantService.getLatestSession(10L)).thenReturn(session);

        assertEquals(session, controller.latestSession().get("data"));
        verify(assistantService).getLatestSession(10L);
    }

    @Test
    void createSession_shouldCreateSessionForCurrentUser()
    {
        setLoginUser(10L, "lobster");
        BballAiAssistantSession session = buildSession(8L, "新会话");
        when(assistantService.createSession(10L, null)).thenReturn(session);

        assertEquals(session, controller.createSession().get("data"));
        verify(assistantService).createSession(10L, null);
    }

    @Test
    void sessionMessages_shouldReadMessagesForCurrentUser()
    {
        setLoginUser(10L, "lobster");
        BballAiAssistantMessage message = new BballAiAssistantMessage();
        message.setMessageId(11L);
        message.setContent("hello");
        when(assistantService.listMessages(10L, 9L)).thenReturn(Collections.singletonList(message));

        assertEquals(1, ((java.util.List<?>) controller.sessionMessages(9L).get("data")).size());
        verify(assistantService).listMessages(10L, 9L);
    }

    @Test
    void sessionHistory_shouldReadHistoryForCurrentUser()
    {
        setLoginUser(10L, "lobster");
        when(assistantService.listSessions(10L)).thenReturn(Collections.singletonList(buildSession(9L, "历史会话")));

        assertEquals(1, ((java.util.List<?>) controller.sessionHistory().get("data")).size());
        verify(assistantService).listSessions(10L);
    }

    @Test
    void confirmationStatus_shouldMarkOrphanedConfirmedExecutionInterrupted()
    {
        setLoginUser(10L, "lobster");
        AssistantToolConfirmation confirmation = confirmation("CONFIRMED");
        when(confirmations.findOwnedByUser("confirm-a", 10L)).thenReturn(confirmation);
        when(runs.isActiveConfirmation(10L, 20L, "confirm-a")).thenReturn(false);
        when(confirmations.markInterrupted("confirm-a", 10L, 20L)).thenReturn(1);
        when(messages.selectMessagesBySessionId(20L)).thenReturn(Collections.emptyList());

        AssistantWorkspaceController.DecisionResult result = (AssistantWorkspaceController.DecisionResult)
            workspaceController.confirmationExecutionStatus("confirm-a").get("data");

        assertEquals("INTERRUPTED", result.status);
        assertEquals("interrupted", result.tool.status);
        assertEquals("INTERRUPTED", result.tool.confirmationStatus);
        verify(confirmations).markInterrupted("confirm-a", 10L, 20L);
    }

    @Test
    void confirmationStatus_shouldKeepActiveExecutionConfirmed()
    {
        setLoginUser(10L, "lobster");
        AssistantToolConfirmation confirmation = confirmation("CONFIRMED");
        when(confirmations.findOwnedByUser("confirm-a", 10L)).thenReturn(confirmation);
        when(runs.isActiveConfirmation(10L, 20L, "confirm-a")).thenReturn(true);
        when(messages.selectMessagesBySessionId(20L)).thenReturn(Collections.emptyList());

        AssistantWorkspaceController.DecisionResult result = (AssistantWorkspaceController.DecisionResult)
            workspaceController.confirmationExecutionStatus("confirm-a").get("data");

        assertEquals("CONFIRMED", result.status);
        verify(confirmations, org.mockito.Mockito.never()).markInterrupted("confirm-a", 10L, 20L);
    }

    @Test
    void confirmationStatus_shouldReloadStateWhenConcurrentTransitionWins()
    {
        setLoginUser(10L, "lobster");
        AssistantToolConfirmation confirmed = confirmation("CONFIRMED");
        AssistantToolConfirmation executed = confirmation("EXECUTED");
        when(confirmations.findOwnedByUser("confirm-a", 10L)).thenReturn(confirmed, executed);
        when(runs.isActiveConfirmation(10L, 20L, "confirm-a")).thenReturn(false);
        when(confirmations.markInterrupted("confirm-a", 10L, 20L)).thenReturn(0);
        when(messages.selectMessagesBySessionId(20L)).thenReturn(Collections.emptyList());

        AssistantWorkspaceController.DecisionResult result = (AssistantWorkspaceController.DecisionResult)
            workspaceController.confirmationExecutionStatus("confirm-a").get("data");

        assertEquals("EXECUTED", result.status);
        verify(confirmations).findOwnedByUser("confirm-a", 10L);
    }

    @Test
    void decide_shouldReturnCancelledWhenConfirmedExecutionIsCancelled()
    {
        setLoginUser(10L, "lobster");
        AssistantToolConfirmation pending = confirmation("PENDING");
        AssistantToolConfirmation confirmed = confirmation("CONFIRMED");
        AssistantRunContext context = org.mockito.Mockito.mock(AssistantRunContext.class);
        when(confirmations.findOwnedByUser("confirm-a", 10L)).thenReturn(pending);
        when(assistantService.resolveSession(10L, 20L, null)).thenReturn(buildSession(20L, "会话"));
        when(runs.openConfirmation(org.mockito.ArgumentMatchers.eq(10L), org.mockito.ArgumentMatchers.eq(20L),
            org.mockito.ArgumentMatchers.eq("confirm-a"), anySet(), any())).thenReturn(context);
        when(confirmations.decide("confirm-a", 10L, 20L, true)).thenReturn(confirmed);
        when(tools.executeConfirmed(confirmed, context)).thenThrow(new java.util.concurrent.CancellationException());
        when(messages.selectMessagesBySessionId(20L)).thenReturn(Collections.emptyList());

        AssistantWorkspaceController.DecisionRequest request = new AssistantWorkspaceController.DecisionRequest();
        request.decision = "confirm";
        AssistantWorkspaceController.DecisionResult result = (AssistantWorkspaceController.DecisionResult)
            workspaceController.decide("confirm-a", request).get("data");

        assertEquals("CANCELLED", result.status);
        assertEquals("stopped", result.tool.status);
    }

    @Test
    void cancel_shouldPersistCancelledConfirmationStateInMessageTrace()
    {
        setLoginUser(10L, "lobster");
        BballAiAssistantMessage message = new BballAiAssistantMessage();
        message.setMessageId(31L);
        message.setSessionId(20L);
        message.setUserId(10L);
        message.setRole("assistant");
        hoop.ballshow.ai.assistant.runtime.AssistantToolTrace trace = new hoop.ballshow.ai.assistant.runtime.AssistantToolTrace();
        trace.callId = "call-1";
        trace.name = "generate_player_report";
        trace.status = "confirmation_required";
        trace.confirmationId = "confirm-a";
        message.setToolTraceJson(com.alibaba.fastjson2.JSON.toJSONString(Collections.singletonList(trace)));
        AssistantToolConfirmation pending = confirmation("PENDING");
        AssistantToolConfirmation cancelled = confirmation("CANCELLED");
        when(messages.selectMessagesBySessionId(20L)).thenReturn(Collections.singletonList(message));
        when(confirmations.findOwnedByUser("confirm-a", 10L)).thenReturn(pending, cancelled);
        when(confirmations.cancelPending("confirm-a", 10L, 20L)).thenReturn(1);

        workspaceController.cancel(20L);

        java.util.List<hoop.ballshow.ai.assistant.runtime.AssistantToolTrace> saved =
            com.alibaba.fastjson2.JSON.parseArray(message.getToolTraceJson(),
                hoop.ballshow.ai.assistant.runtime.AssistantToolTrace.class);
        assertEquals("stopped", saved.get(0).status);
        assertEquals("CANCELLED", saved.get(0).confirmationStatus);
        verify(messages).updateMessage(message);
    }

    private AssistantToolConfirmation confirmation(String status)
    {
        AssistantToolConfirmation confirmation = new AssistantToolConfirmation();
        confirmation.setConfirmationId("confirm-a");
        confirmation.setUserId(10L);
        confirmation.setSessionId(20L);
        confirmation.setToolName("generate_player_report");
        confirmation.setStatus(status);
        return confirmation;
    }

    private BballAiAssistantSession buildSession(Long sessionId, String title)
    {
        BballAiAssistantSession session = new BballAiAssistantSession();
        session.setSessionId(sessionId);
        session.setTitle(title);
        return session;
    }

    private void setLoginUser(Long userId, String username)
    {
        SysUser user = new SysUser();
        user.setUserId(userId);
        user.setUserName(username);
        user.setPassword("secret");

        LoginUser loginUser = new LoginUser(userId, 1L, user, Collections.emptySet());
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(loginUser, null, loginUser.getAuthorities())
        );
    }
}
