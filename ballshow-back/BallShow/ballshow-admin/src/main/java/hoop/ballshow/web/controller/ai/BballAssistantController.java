package hoop.ballshow.web.controller.ai;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.ai.assistant.agent.AssistantActionStep;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantSession;
import hoop.ballshow.ai.assistant.dto.AssistantChatReply;
import hoop.ballshow.ai.assistant.dto.AssistantChatRequest;
import hoop.ballshow.ai.assistant.service.IBballAiAssistantService;
import hoop.ballshow.ai.assistant.support.AssistantStreamChunker;
import hoop.ballshow.common.annotation.RateLimiter;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.enums.LimitType;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.StringUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import javax.annotation.Resource;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import java.util.HashSet;
import java.io.UncheckedIOException;
import hoop.ballshow.ai.assistant.runtime.AssistantRunContext;
import hoop.ballshow.ai.assistant.runtime.AssistantRunRegistry;
import hoop.ballshow.ai.assistant.runtime.AssistantToolTrace;
import hoop.ballshow.ai.assistant.runtime.AssistantToolConfirmationService;

@RestController
@RequestMapping("/ai/assistant")
public class BballAssistantController extends BaseController
{
    private static final Logger log = LoggerFactory.getLogger(BballAssistantController.class);

    @Resource
    private IBballAiAssistantService assistantService;

    @Resource
    private AssistantRunRegistry runRegistry;

    @Resource
    private AssistantToolConfirmationService confirmations;

    @PreAuthorize("@ss.hasPermi('ai:assistant:history')")
    @GetMapping("/session/latest")
    public AjaxResult latestSession()
    {
        return success(assistantService.getLatestSession(SecurityUtils.getUserId()));
    }

    @PreAuthorize("@ss.hasPermi('ai:assistant:chat')")
    @PostMapping("/session")
    public AjaxResult createSession()
    {
        return success(assistantService.createSession(SecurityUtils.getUserId(), null));
    }

    @PreAuthorize("@ss.hasPermi('ai:assistant:history')")
    @GetMapping("/session/{sessionId}/messages")
    public AjaxResult sessionMessages(@PathVariable("sessionId") Long sessionId)
    {
        List<BballAiAssistantMessage> messages = assistantService.listMessages(SecurityUtils.getUserId(), sessionId);
        return success(messages);
    }

    @PreAuthorize("@ss.hasPermi('ai:assistant:history')")
    @DeleteMapping("/session/{sessionId}")
    public AjaxResult deleteSession(@PathVariable("sessionId") Long sessionId)
    {
        Long userId = SecurityUtils.getUserId();
        assistantService.resolveSession(userId, sessionId, null);
        confirmations.cancelPendingForSession(userId, sessionId);
        assistantService.deleteSession(userId, sessionId);
        return success();
    }

    @PreAuthorize("@ss.hasPermi('ai:assistant:history')")
    @GetMapping("/history")
    public AjaxResult sessionHistory()
    {
        return success(assistantService.listSessions(SecurityUtils.getUserId()));
    }

    @PreAuthorize("@ss.hasPermi('ai:assistant:chat')")
    @RateLimiter(count = 20, time = 60, limitType = LimitType.USER)
    @PostMapping(value = "/chat/stream", produces = "application/x-ndjson;charset=UTF-8")
    public ResponseEntity<StreamingResponseBody> chatStream(@RequestBody AssistantChatRequest request)
    {
        if (request == null || !StringUtils.hasText(request.getContent()))
            throw new hoop.ballshow.common.exception.ServiceException("消息内容不能为空");
        if (request.getContent().length() > 12000)
            throw new hoop.ballshow.common.exception.ServiceException("单次消息请控制在 12000 字以内");
        Long userId = SecurityUtils.getUserId();
        BballAiAssistantSession session =
            assistantService.resolveSession(userId, request.getSessionId(), request.getAssistantCode());

        request.setSessionId(session.getSessionId());
        Set<String> permissions = new HashSet<>(SecurityUtils.getLoginUser().getPermissions());
        StreamingResponseBody body = outputStream -> {
            try (AssistantRunContext context = runRegistry.open(userId, session.getSessionId(), permissions,
                trace -> {
                    try { writeEvent(outputStream, new ToolEvent(trace)); }
                    catch (IOException error) { throw new UncheckedIOException(error); }
                }))
            {
                streamReply(outputStream, userId, session, request, context);
            }
            catch (hoop.ballshow.common.exception.ServiceException error)
            {
                writeEvent(outputStream, AssistantStreamEvent.error(resolveErrorMessage(error)));
            }
        };
        return ResponseEntity.ok()
            .header(HttpHeaders.CACHE_CONTROL, "no-cache")
            .contentType(MediaType.parseMediaType("application/x-ndjson;charset=UTF-8"))
            .body(body);
    }

    private void streamReply(OutputStream outputStream, Long userId, BballAiAssistantSession session,
                             AssistantChatRequest request, AssistantRunContext context) throws IOException
    {
        writeEvent(outputStream, AssistantStreamEvent.session(session));

        AssistantChatReply reply = loadReply(outputStream, userId, session, request, context);
        if (reply == null)
        {
            return;
        }

        writeScenarioEvents(outputStream, reply);
        writeDeltaEvents(outputStream, reply.getAssistantMessage());
        writeEvent(outputStream, AssistantStreamEvent.done(resolveReplySession(session, reply), reply.getAssistantMessage(), reply.getFollowUpPrompts()));
    }

    private AssistantChatReply loadReply(OutputStream outputStream, Long userId, BballAiAssistantSession session,
                                         AssistantChatRequest request, AssistantRunContext context) throws IOException
    {
        try
        {
            return assistantService.chat(
                userId,
                request, context
            );
        }
        catch (Exception e)
        {
            log.warn("AI assistant chat failed, sessionId={}, userId={}", session.getSessionId(), userId, e);
            writeEvent(outputStream, AssistantStreamEvent.error(resolveErrorMessage(e)));
            return null;
        }
    }

    private void writeScenarioEvents(OutputStream outputStream, AssistantChatReply reply) throws IOException
    {
        if (reply == null)
        {
            return;
        }
        if (hasRenderableActions(reply) && StringUtils.hasText(reply.getPlanSummary()))
        {
            writeEvent(outputStream, AssistantStreamEvent.plan(reply.getPlanSummary()));
        }
        if (reply.getActions() == null)
        {
            return;
        }
        for (AssistantActionStep action : reply.getActions())
        {
            if (action == null)
            {
                continue;
            }
            writeEvent(outputStream, AssistantStreamEvent.action(action));
        }
    }

    private boolean hasRenderableActions(AssistantChatReply reply)
    {
        if (reply == null || reply.getActions() == null || reply.getActions().isEmpty())
        {
            return false;
        }
        for (AssistantActionStep action : reply.getActions())
        {
            if (action != null)
            {
                return true;
            }
        }
        return false;
    }

    private void writeDeltaEvents(OutputStream outputStream, BballAiAssistantMessage assistantMessage) throws IOException
    {
        String content = assistantMessage == null ? "" : assistantMessage.getContent();
        for (String chunk : AssistantStreamChunker.split(content))
        {
            writeEvent(outputStream, AssistantStreamEvent.delta(chunk));
        }
    }

    private BballAiAssistantSession resolveReplySession(BballAiAssistantSession session, AssistantChatReply reply)
    {
        return reply != null && reply.getSession() != null ? reply.getSession() : session;
    }

    private String resolveErrorMessage(Exception error)
    {
        if (error == null || !StringUtils.hasText(error.getMessage()))
        {
            return "AI 回复失败。";
        }
        if (error instanceof java.util.concurrent.CancellationException) return "任务已停止";
        return error instanceof hoop.ballshow.common.exception.ServiceException
            ? error.getMessage() : "智能体执行失败，请检查模型配置或稍后重试";
    }

    private void writeEvent(OutputStream outputStream, Object event) throws IOException
    {
        outputStream.write(JSON.toJSONString(event).getBytes(StandardCharsets.UTF_8));
        outputStream.write('\n');
        outputStream.flush();
    }
    public static final class ToolEvent
    {
        public final String type;
        public final AssistantToolTrace tool;
        public ToolEvent(AssistantToolTrace tool)
        {
            this.type = tool != null && tool.confirmationId != null ? "confirmation_required" : "tool";
            this.tool = tool;
        }
    }
}
