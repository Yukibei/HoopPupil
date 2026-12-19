package hoop.ballshow.web.controller.ai;

import hoop.ballshow.ai.assistant.agent.AssistantActionPayload;
import hoop.ballshow.ai.assistant.agent.AssistantActionStep;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantSession;
import hoop.ballshow.ai.assistant.dto.AssistantChatReply;
import hoop.ballshow.ai.assistant.dto.AssistantChatRequest;
import hoop.ballshow.ai.assistant.service.IBballAiAssistantService;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballAssistantControllerTest
{
    @Mock
    private IBballAiAssistantService assistantService;

    @InjectMocks
    private BballAssistantController controller;

    @AfterEach
    void clearSecurityContext()
    {
        SecurityContextHolder.clearContext();
    }

    @Test
    void chatStream_shouldWriteSessionPlanActionDeltaAndDoneEventsInOrder() throws Exception
    {
        setLoginUser(10L, "lobster");

        AssistantChatRequest request = buildRequest();
        BballAiAssistantSession session = buildSession();
        AssistantChatReply reply = buildReply(session);

        when(assistantService.resolveSession(10L, 9L, "lobster-ai")).thenReturn(session);
        when(assistantService.chat(10L, request)).thenReturn(reply);

        ResponseEntity<StreamingResponseBody> response = controller.chatStream(request);
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        response.getBody().writeTo(outputStream);

        String[] lines = outputStream.toString(StandardCharsets.UTF_8.name()).trim().split("\\r?\\n");
        assertEquals(5, lines.length);
        assertTrue(lines[0].contains("\"type\":\"session\""));
        assertTrue(lines[1].contains("\"type\":\"plan\""));
        assertTrue(lines[2].contains("\"type\":\"action\""));
        assertTrue(lines[2].contains("\"pageKey\":\"reid-video-search\""));
        assertTrue(lines[2].contains("\"targetKey\":\"upload-dropzone\""));
        assertTrue(!lines[2].contains("\"elementKey\""));
        assertTrue(lines[3].contains("\"type\":\"delta\""));
        assertTrue(lines[4].contains("\"type\":\"done\""));
    }

    @Test
    void chatStream_shouldWriteErrorEventWhenAssistantChatFails() throws Exception
    {
        setLoginUser(10L, "lobster");

        AssistantChatRequest request = buildRequest();
        BballAiAssistantSession session = buildSession();

        when(assistantService.resolveSession(10L, 9L, "lobster-ai")).thenReturn(session);
        when(assistantService.chat(10L, request))
            .thenThrow(new RuntimeException("stream failed"));

        ResponseEntity<StreamingResponseBody> response = controller.chatStream(request);
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        response.getBody().writeTo(outputStream);

        String[] lines = outputStream.toString(StandardCharsets.UTF_8.name()).trim().split("\\r?\\n");
        assertEquals(2, lines.length);
        assertTrue(lines[0].contains("\"type\":\"session\""));
        assertTrue(lines[1].contains("\"type\":\"error\""));
        assertTrue(lines[1].contains("stream failed"));
    }

    @Test
    void chatStream_shouldSkipPlanEventWhenReplyHasNoActions() throws Exception
    {
        setLoginUser(10L, "lobster");

        AssistantChatRequest request = buildRequest();
        BballAiAssistantSession session = buildSession();
        AssistantChatReply reply = new AssistantChatReply();
        BballAiAssistantMessage message = new BballAiAssistantMessage();
        message.setMessageId(13L);
        message.setContent("## 这个项目现在能做什么\n- 首页导览\n- 视频检索");
        message.setModelName("restricted-demo-agent");
        reply.setSession(session);
        reply.setAssistantMessage(message);
        reply.setSceneKey("project-intro");
        reply.setPlanSummary("我会先概括当前版本的产品能力。");
        reply.setActions(Collections.<AssistantActionStep>emptyList());

        when(assistantService.resolveSession(10L, 9L, "lobster-ai")).thenReturn(session);
        when(assistantService.chat(10L, request)).thenReturn(reply);

        ResponseEntity<StreamingResponseBody> response = controller.chatStream(request);
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        response.getBody().writeTo(outputStream);

        String[] lines = outputStream.toString(StandardCharsets.UTF_8.name()).trim().split("\\r?\\n");
        assertEquals(4, lines.length);
        assertTrue(lines[0].contains("\"type\":\"session\""));
        assertTrue(lines[1].contains("\"type\":\"delta\""));
        assertTrue(lines[2].contains("\"type\":\"delta\""));
        assertTrue(lines[3].contains("\"type\":\"done\""));
    }

    @Test
    void chatStream_shouldPropagateStreamRenderFailureAfterReplyIsPersisted() throws Exception
    {
        setLoginUser(10L, "lobster");

        AssistantChatRequest request = buildRequest();
        BballAiAssistantSession session = buildSession();
        AssistantChatReply reply = buildReply(session);

        when(assistantService.resolveSession(10L, 9L, "lobster-ai")).thenReturn(session);
        when(assistantService.chat(10L, request)).thenReturn(reply);

        ResponseEntity<StreamingResponseBody> response = controller.chatStream(request);
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        OutputStream failingOutputStream = new FailingJsonEventOutputStream(outputStream, 2);

        assertThrows(IOException.class, () -> response.getBody().writeTo(failingOutputStream));

        String body = outputStream.toString(StandardCharsets.UTF_8.name());
        assertTrue(body.contains("\"type\":\"session\""));
        assertTrue(!body.contains("\"type\":\"error\""));
    }

    @Test
    void deleteSession_shouldInvokeAssistantService()
    {
        setLoginUser(10L, "lobster");

        assertEquals(200, controller.deleteSession(9L).get("code"));
        verify(assistantService).deleteSession(10L, 9L);
    }

    private AssistantChatRequest buildRequest()
    {
        AssistantChatRequest request = new AssistantChatRequest();
        request.setSessionId(9L);
        request.setAssistantCode("lobster-ai");
        request.setContent("帮我演示视频检索");
        return request;
    }

    private BballAiAssistantSession buildSession()
    {
        BballAiAssistantSession session = new BballAiAssistantSession();
        session.setSessionId(9L);
        session.setTitle("视频检索演示");
        return session;
    }

    private AssistantChatReply buildReply(BballAiAssistantSession session)
    {
        BballAiAssistantMessage message = new BballAiAssistantMessage();
        message.setMessageId(12L);
        message.setContent("页面已打开。");
        message.setModelName("restricted-demo-agent");

        AssistantChatReply reply = new AssistantChatReply();
        reply.setSession(session);
        reply.setAssistantMessage(message);
        reply.setSceneKey("video-search-guide");
        reply.setPlanSummary("先打开视频检索页");
        reply.setActions(Collections.singletonList(
            AssistantActionStep.of(
                "highlight-1",
                "highlight",
                "高亮视频上传区",
                AssistantActionPayload.target("reid-video-search", "upload-dropzone")
            )
        ));
        return reply;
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

    private static class FailingJsonEventOutputStream extends OutputStream
    {
        private final OutputStream delegate;
        private final int failOnJsonWrite;
        private int jsonWriteCount = 0;

        private FailingJsonEventOutputStream(OutputStream delegate, int failOnJsonWrite)
        {
            this.delegate = delegate;
            this.failOnJsonWrite = failOnJsonWrite;
        }

        @Override
        public void write(byte[] b) throws IOException
        {
            write(b, 0, b.length);
        }

        @Override
        public void write(byte[] b, int off, int len) throws IOException
        {
            jsonWriteCount++;
            if (jsonWriteCount == failOnJsonWrite)
            {
                throw new IOException("simulated render failure");
            }
            delegate.write(b, off, len);
        }

        @Override
        public void write(int b) throws IOException
        {
            delegate.write(b);
        }

        @Override
        public void flush() throws IOException
        {
            delegate.flush();
        }
    }
}
