package hoop.ballshow.ai.assistant.service.impl;

import hoop.ballshow.ai.assistant.agent.RestrictedAgentPlan;
import hoop.ballshow.ai.assistant.agent.RestrictedAgentContextPlanner;
import hoop.ballshow.ai.assistant.agent.RestrictedDemoScenarioPlanner;
import hoop.ballshow.ai.assistant.agent.support.RestrictedAgentScriptPolicy;
import hoop.ballshow.ai.assistant.agent.support.AssistantBusinessIntent;
import hoop.ballshow.ai.assistant.agent.guide.RestrictedGuideScenarioPlanner;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantSession;
import hoop.ballshow.ai.assistant.dto.AssistantChatReply;
import hoop.ballshow.ai.assistant.dto.AssistantChatRequest;
import hoop.ballshow.ai.assistant.mapper.BballAiAssistantMessageMapper;
import hoop.ballshow.ai.assistant.mapper.BballAiAssistantSessionMapper;
import hoop.ballshow.ai.assistant.service.IBballAiAssistantService;
import hoop.ballshow.ai.assistant.support.AiAssistantSchemaSupport;
import hoop.ballshow.ai.assistant.support.AssistantPromptBuilder;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.StringUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.Date;
import java.util.List;

@Service
public class BballAiAssistantServiceImpl implements IBballAiAssistantService
{
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(BballAiAssistantServiceImpl.class);
    private static final String STATUS_ACTIVE = "active";
    private static final String STREAM_DONE = "done";
    private static final String STREAM_FAILED = "failed";
    private static final String ROLE_USER = "user";
    private static final String ROLE_ASSISTANT = "assistant";
    private static final String DEFAULT_TITLE = "\u65b0\u5bf9\u8bdd";
    private static final String DEMO_AGENT_MODEL_NAME = "restricted-demo-agent";

    @Resource
    private BballAiAssistantSessionMapper sessionMapper;

    @Resource
    private BballAiAssistantMessageMapper messageMapper;

    @Resource
    private AiAssistantSchemaSupport schemaSupport;

    @Resource
    private RestrictedDemoScenarioPlanner restrictedDemoScenarioPlanner;

    @Resource
    private RestrictedAgentContextPlanner restrictedAgentContextPlanner;

    @Resource
    private RestrictedGuideScenarioPlanner restrictedGuideScenarioPlanner;

    @Resource
    private hoop.ballshow.ai.assistant.runtime.AssistantSkillRuntime skillRuntime;
    @Resource
    private hoop.ballshow.ai.assistant.graph.ReportWorkflow reportWorkflow;
    @Resource
    private hoop.ballshow.ai.assistant.mapper.AssistantGraphMapper graphRuns;
    @Resource
    private hoop.ballshow.ai.assistant.graph.PageWorkflow pages;

    @Resource
    private hoop.ballshow.ai.assistant.runtime.AssistantRunRegistry runRegistry;

    @Value("${assistant.demo-mode:false}")
    private boolean demoModeEnabled = false;

    @Override
    public BballAiAssistantSession getLatestSession(Long userId)
    {
        ensureSchemaReady();
        BballAiAssistantSession session = sessionMapper.selectLatestSessionByUserId(userId);
        if (session != null)
        {
            return session;
        }
        return createSession(userId, AssistantPromptBuilder.DEFAULT_ASSISTANT_CODE);
    }

    @Override
    public BballAiAssistantSession createSession(Long userId, String assistantCode)
    {
        ensureSchemaReady();
        Date now = DateUtils.getNowDate();
        BballAiAssistantSession session = new BballAiAssistantSession();
        session.setUserId(userId);
        session.setAssistantCode(normalizeAssistantCode(assistantCode));
        session.setTitle(DEFAULT_TITLE);
        session.setLastMessagePreview("");
        session.setLastMessageTime(now);
        session.setStatus(STATUS_ACTIVE);
        session.setCreateTime(now);
        session.setUpdateTime(now);
        sessionMapper.insertSession(session);
        return session;
    }

    @Override
    public BballAiAssistantSession resolveSession(Long userId, Long sessionId, String assistantCode)
    {
        ensureSchemaReady();
        if (sessionId == null)
        {
            return getLatestSession(userId);
        }
        BballAiAssistantSession session = sessionMapper.selectSessionById(sessionId);
        if (session == null || !userId.equals(session.getUserId()))
        {
            throw new ServiceException("AI \u4f1a\u8bdd\u4e0d\u5b58\u5728\u6216\u65e0\u6743\u8bbf\u95ee");
        }
        if (!StringUtils.hasText(session.getAssistantCode()))
        {
            session.setAssistantCode(normalizeAssistantCode(assistantCode));
            session.setUpdateTime(DateUtils.getNowDate());
            sessionMapper.updateSession(session);
        }
        return session;
    }

    @Override
    public List<BballAiAssistantSession> listSessions(Long userId)
    {
        ensureSchemaReady();
        return sessionMapper.selectSessionHistoryByUserId(userId);
    }

    @Override
    public List<BballAiAssistantMessage> listMessages(Long userId, Long sessionId)
    {
        ensureSchemaReady();
        BballAiAssistantSession session = resolveSession(userId, sessionId, AssistantPromptBuilder.DEFAULT_ASSISTANT_CODE);
        return messageMapper.selectMessagesBySessionId(session.getSessionId());
    }

    @Override
    public void deleteSession(Long userId, Long sessionId)
    {
        ensureSchemaReady();
        if (sessionId == null)
        {
            throw new ServiceException("AI 会话不存在或无权访问");
        }
        BballAiAssistantSession session = resolveSession(
            userId,
            sessionId,
            AssistantPromptBuilder.DEFAULT_ASSISTANT_CODE
        );
        graphRuns.stop(userId, session.getSessionId());
        messageMapper.deleteMessagesBySessionId(session.getSessionId());
        sessionMapper.deleteSessionByIdAndUserId(session.getSessionId(), userId);
    }

    @Override
    public AssistantChatReply chat(Long userId, AssistantChatRequest request)
    {
        BballAiAssistantSession session = resolveSession(userId, request.getSessionId(), request.getAssistantCode());
        request.setSessionId(session.getSessionId());
        try (hoop.ballshow.ai.assistant.runtime.AssistantRunContext context = runRegistry.open(userId,
            session.getSessionId(), hoop.ballshow.common.utils.SecurityUtils.getLoginUser().getPermissions(), trace -> { }))
        {
            return chat(userId, request, context);
        }
    }

    @Override
    public AssistantChatReply chat(Long userId, AssistantChatRequest request,
        hoop.ballshow.ai.assistant.runtime.AssistantRunContext context)
    {
        ensureSchemaReady();
        if (!userId.equals(context.userId)) throw new ServiceException("智能体账户上下文不匹配");
        context.checkRunning();
        Long sessionId = request == null ? null : request.getSessionId();
        String assistantCode = request == null ? null : request.getAssistantCode();
        String content = request == null ? null : request.getContent();
        if (!StringUtils.hasText(content))
        {
            throw new ServiceException("\u6d88\u606f\u5185\u5bb9\u4e0d\u80fd\u4e3a\u7a7a");
        }

        if (content.length() > 12000) throw new ServiceException("单次消息请控制在 12000 字以内");
        BballAiAssistantSession session = resolveSession(userId, sessionId, assistantCode);
        if (!session.getSessionId().equals(context.sessionId)) throw new ServiceException("智能体会话上下文不匹配");
        ResumeState resume = resolveResumeState(userId, session.getSessionId(), request.getResumeMessageId());
        if (resume != null)
        {
            content = resume.originalContent;
            request.setContent(content);
        }
        Date now = DateUtils.getNowDate();

        String userMessageContent = resume == null ? content.trim() : "继续执行此任务：" + content.trim();
        BballAiAssistantMessage userMessage = buildMessage(session.getSessionId(), userId, ROLE_USER, userMessageContent);
        userMessage.setStreamStatus(STREAM_DONE);
        userMessage.setCreateTime(now);
        messageMapper.insertMessage(userMessage);

        boolean report = reportWorkflow.matches(content);
        RestrictedAgentPlan restrictedPlan = report ? null : resolveRestrictedPlan(request);
        if (restrictedPlan != null)
        {
            BballAiAssistantMessage assistantMessage = buildMessage(
                session.getSessionId(), userId, ROLE_ASSISTANT, restrictedPlan.getAssistantReply());
            assistantMessage.setCreateTime(DateUtils.getNowDate());
            assistantMessage.setModelName(DEMO_AGENT_MODEL_NAME);
            assistantMessage.setStreamStatus(STREAM_DONE);
            messageMapper.insertMessage(assistantMessage);
            updateSessionAfterSuccess(session, content, restrictedPlan.getAssistantReply());
            return buildReply(session, userMessage, assistantMessage, restrictedPlan);
        }

        List<BballAiAssistantMessage> history = messageMapper.selectRecentCompletedMessages(
            session.getSessionId(), userId, userMessage.getMessageId());
        java.util.List<hoop.ballshow.ai.assistant.runtime.AssistantToolTrace> traces = new java.util.ArrayList<>();
        BballAiAssistantMessage assistantMessage = buildMessage(session.getSessionId(), userId, ROLE_ASSISTANT, "");
        assistantMessage.setCreateTime(DateUtils.getNowDate());
        assistantMessage.setStreamStatus("streaming");
        messageMapper.insertMessage(assistantMessage);
        context.recordToolsWith(trace -> {
            assistantMessage.setToolTraceJson(com.alibaba.fastjson2.JSON.toJSONString(traces));
            if (context.isCancelled()) assistantMessage.setStreamStatus("stopped");
            messageMapper.updateMessage(assistantMessage);
        });

        try
        {
            hoop.ballshow.ai.assistant.runtime.AssistantSkillRuntime.Result result =
                report ? new hoop.ballshow.ai.assistant.runtime.AssistantSkillRuntime.Result(
                    reportWorkflow.start(context, userMessage.getMessageId(), content, null, null).prompt, "assistant-graph") :
                skillRuntime.respond(context, request, history, userMessage.getMessageId(), traces,
                    resume == null ? java.util.Collections.emptyList() : resume.traces);
            context.checkRunning();
            String reply = result.content;
            assistantMessage.setContent(reply);
            assistantMessage.setModelName(result.model);
            assistantMessage.setToolTraceJson(com.alibaba.fastjson2.JSON.toJSONString(traces));
            assistantMessage.setStreamStatus(STREAM_DONE);
            messageMapper.updateMessage(assistantMessage);
            updateSessionAfterSuccess(session, content, reply);
            AssistantChatReply replyMessage = buildReply(session, userMessage, assistantMessage, null);
            if (result.actions != null && !result.actions.isEmpty())
            {
                replyMessage.setPlanSummary(result.planSummary);
                replyMessage.setActions(pages.prepare(session.getUserId(), session.getSessionId(), result.actions));
            }
            return replyMessage;
        }
        catch (Exception e)
        {
            log.warn("智能体执行结束 userId={}, sessionId={}", userId, session.getSessionId(), e);
            assistantMessage.setContent("");
            boolean stopped = context.isCancelled() || e instanceof java.util.concurrent.CancellationException;
            if (stopped) skillRuntime.cancelPendingProposals(context, traces);
            assistantMessage.setStreamStatus(stopped ? "stopped" : STREAM_FAILED);
            assistantMessage.setErrorMessage(stopped ? "任务已停止"
                : e instanceof ServiceException ? e.getMessage() : "智能体执行失败，请稍后重试");
            assistantMessage.setToolTraceJson(com.alibaba.fastjson2.JSON.toJSONString(traces));
            messageMapper.updateMessage(assistantMessage);

            session.setLastMessagePreview(AssistantPromptBuilder.preview(content, 48));
            session.setLastMessageTime(DateUtils.getNowDate());
            session.setUpdateTime(session.getLastMessageTime());
            sessionMapper.updateSession(session);
            if (stopped) throw new java.util.concurrent.CancellationException("任务已停止");
            if (e instanceof ServiceException) throw (ServiceException) e;
            throw new ServiceException("智能体执行失败，请检查模型配置或稍后重试");
        }
    }

    private ResumeState resolveResumeState(Long userId, Long sessionId, Long resumeMessageId)
    {
        if (resumeMessageId == null) return null;

        List<BballAiAssistantMessage> messages = messageMapper.selectMessagesBySessionId(sessionId);
        int assistantIndex = -1;
        for (int index = 0; index < messages.size(); index++)
        {
            BballAiAssistantMessage message = messages.get(index);
            if (resumeMessageId.equals(message.getMessageId()) && userId.equals(message.getUserId())
                && sessionId.equals(message.getSessionId()) && ROLE_ASSISTANT.equals(message.getRole())
                && ("failed".equals(message.getStreamStatus()) || "stopped".equals(message.getStreamStatus())
                    || "streaming".equals(message.getStreamStatus())))
            {
                assistantIndex = index;
                break;
            }
        }
        if (assistantIndex < 0) throw new ServiceException("该任务不可恢复或无权访问");

        BballAiAssistantMessage sourceUserMessage = null;
        for (int index = assistantIndex - 1; index >= 0; index--)
        {
            BballAiAssistantMessage message = messages.get(index);
            if (!userId.equals(message.getUserId()) || !sessionId.equals(message.getSessionId())) continue;
            if (ROLE_USER.equals(message.getRole()))
            {
                sourceUserMessage = message;
                break;
            }
        }
        if (sourceUserMessage == null || !StringUtils.hasText(sourceUserMessage.getContent()))
            throw new ServiceException("找不到任务的原始请求，无法继续");

        List<hoop.ballshow.ai.assistant.runtime.AssistantToolTrace> traces;
        try
        {
            traces = com.alibaba.fastjson2.JSON.parseArray(assistantMessageTrace(messages.get(assistantIndex)),
                hoop.ballshow.ai.assistant.runtime.AssistantToolTrace.class);
        }
        catch (RuntimeException error)
        {
            throw new ServiceException("任务记录无法读取，请查看历史工具记录");
        }
        if (traces == null) traces = new java.util.ArrayList<>();
        if (traces.stream().anyMatch(trace -> trace != null && ("running".equals(trace.status)
            || "interrupted".equals(trace.status)
            || hoop.ballshow.ai.assistant.domain.AssistantToolConfirmation.INTERRUPTED.equals(trace.confirmationStatus))))
            throw new ServiceException("任务中断时有操作结果待核验，请先核对工具记录后再继续");
        return new ResumeState(sourceUserMessage.getContent(), traces);
    }

    private String assistantMessageTrace(BballAiAssistantMessage message)
    {
        return message.getToolTraceJson() == null ? "[]" : message.getToolTraceJson();
    }

    private static class ResumeState
    {
        private final String originalContent;
        private final List<hoop.ballshow.ai.assistant.runtime.AssistantToolTrace> traces;

        private ResumeState(String originalContent,
                            List<hoop.ballshow.ai.assistant.runtime.AssistantToolTrace> traces)
        {
            this.originalContent = originalContent;
            this.traces = traces;
        }
    }

    private void ensureSchemaReady()
    {
        try
        {
            schemaSupport.ensureSchemaReady();
        }
        catch (RuntimeException e)
        {
            throw new ServiceException("AI \u52a9\u624b\u6570\u636e\u8868\u521d\u59cb\u5316\u5931\u8d25: " + e.getMessage());
        }
    }

    private BballAiAssistantMessage buildMessage(Long sessionId, Long userId, String role, String content)
    {
        BballAiAssistantMessage message = new BballAiAssistantMessage();
        message.setSessionId(sessionId);
        message.setUserId(userId);
        message.setRole(role);
        message.setContent(content);
        return message;
    }

    private RestrictedAgentPlan resolveRestrictedPlan(AssistantChatRequest request)
    {
        String intent = request == null ? "" : StringUtils.defaultString(request.getContent());
        if (intent.contains("球员数据解读") || intent.contains("球探报告")
            || intent.matches("(?s).*(记住|记下)\\s*[:：].*")) return null;
        if (request != null && request.getAgentContext() != null)
        {
            hoop.ballshow.ai.assistant.dto.AssistantSuggestedScript script =
                request.getAgentContext().getSuggestedScript();
            if (RestrictedAgentScriptPolicy.canExecute(script, request.getAgentContext()))
            {
                return restrictedAgentContextPlanner.plan(request.getAgentContext());
            }
            if ((request.getAgentContext().getUserAttachments() != null
                && !request.getAgentContext().getUserAttachments().isEmpty()) || script != null)
            {
                return null;
            }
        }
        if (AssistantBusinessIntent.requiresAgent(intent))
        {
            return null;
        }
        String content = request == null ? null : request.getContent();
        RestrictedAgentPlan guidePlan = restrictedGuideScenarioPlanner.plan(content);
        if (guidePlan != null)
        {
            return guidePlan;
        }
        return restrictedDemoScenarioPlanner.plan(content);
    }

    private void updateSessionAfterSuccess(BballAiAssistantSession session, String content, String reply)
    {
        session.setTitle(resolveSessionTitle(session, content));
        session.setLastMessagePreview(AssistantPromptBuilder.preview(reply, 48));
        session.setLastMessageTime(DateUtils.getNowDate());
        session.setUpdateTime(session.getLastMessageTime());
        sessionMapper.updateSession(session);
    }

    private AssistantChatReply buildReply(BballAiAssistantSession session, BballAiAssistantMessage userMessage,
                                          BballAiAssistantMessage assistantMessage, RestrictedAgentPlan restrictedPlan)
    {
        AssistantChatReply reply = new AssistantChatReply();
        reply.setSession(session);
        reply.setUserMessage(userMessage);
        reply.setAssistantMessage(assistantMessage);
        if (restrictedPlan != null)
        {
            reply.setSceneKey(restrictedPlan.getSceneKey());
            reply.setPlanSummary(restrictedPlan.getSummary());
            reply.setActions(pages.prepare(session.getUserId(), session.getSessionId(), restrictedPlan.getActions()));
            reply.setFollowUpPrompts(restrictedPlan.getFollowUpPrompts());
        }
        return reply;
    }

    private String normalizeAssistantCode(String assistantCode)
    {
        return StringUtils.hasText(assistantCode) ? assistantCode.trim() : AssistantPromptBuilder.DEFAULT_ASSISTANT_CODE;
    }

    private String resolveSessionTitle(BballAiAssistantSession session, String firstMessage)
    {
        if (session != null && StringUtils.hasText(session.getTitle()) && !DEFAULT_TITLE.equals(session.getTitle()))
        {
            return session.getTitle();
        }
        return AssistantPromptBuilder.buildSessionTitle(firstMessage);
    }
}
