package hoop.ballshow.web.controller.ai.assistant;

import hoop.ballshow.ai.assistant.memory.AssistantMemory;
import hoop.ballshow.ai.assistant.memory.AssistantMemoryService;
import hoop.ballshow.ai.assistant.runtime.AssistantRunRegistry;
import hoop.ballshow.ai.assistant.runtime.AssistantToolCatalog;
import hoop.ballshow.ai.assistant.runtime.AssistantToolConfirmationService;
import hoop.ballshow.ai.assistant.runtime.AssistantToolRegistry;
import hoop.ballshow.ai.assistant.runtime.AssistantToolTrace;
import hoop.ballshow.ai.assistant.runtime.AssistantRunContext;
import hoop.ballshow.ai.assistant.domain.AssistantToolConfirmation;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage;
import hoop.ballshow.ai.assistant.service.IBballAiAssistantService;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.utils.SecurityUtils;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import javax.annotation.Resource;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/ai/assistant")
@PreAuthorize("@ss.hasPermi('ai:assistant:chat')")
public class AssistantWorkspaceController extends BaseController
{
    @Resource
    private AssistantMemoryService memories;
    @Resource
    private IBballAiAssistantService assistant;
    @Resource
    private AssistantRunRegistry runs;
    @Resource
    private hoop.ballshow.ai.assistant.mapper.BballAiAssistantMessageMapper messages;
    @Resource
    private AssistantToolConfirmationService confirmations;
    @Resource
    private AssistantToolRegistry tools;
    @Resource
    private hoop.ballshow.ai.assistant.mapper.AssistantGraphMapper graphRuns;
    @Resource private hoop.ballshow.ai.assistant.mapper.AssistantPageMapper pageRuns;
    @Resource private hoop.ballshow.ai.assistant.graph.PageWorkflow pages;

    @PostMapping("/pages/mobile/{count}")
    public AjaxResult mobilePlan(@PathVariable("count") int count)
    {
        if (count < 1 || count > 8) return error("页面步骤数无效");
        Long user = SecurityUtils.getUserId();
        return AjaxResult.success((Object) pages.begin(user, assistant.getLatestSession(user).getSessionId(), count));
    }

    @PostMapping("/pages/{runId}/{revision}/{operation}")
    public AjaxResult receipt(@PathVariable("runId") java.util.UUID runId, @PathVariable("revision") int revision,
                              @PathVariable("operation") String operation)
    {
        pages.accept(SecurityUtils.getUserId(), runId, revision, operation);
        return success();
    }

    @GetMapping("/skills")
    public AjaxResult skills()
    {
        Set<String> permissions = SecurityUtils.getLoginUser().getPermissions();
        List<Skill> skills = AssistantToolCatalog.TOOLS.stream()
            .filter(tool -> tool.permissions.stream().allMatch(permission -> SecurityUtils.hasPermi(permissions, permission)))
            .map(Skill::new).collect(Collectors.toList());
        return success(skills);
    }

    @GetMapping("/memories")
    public AjaxResult memories()
    {
        return success(memories.list(SecurityUtils.getUserId()));
    }

    @PostMapping("/memories")
    public AjaxResult saveMemory(@RequestBody AssistantMemory memory)
    {
        return success(memories.save(SecurityUtils.getUserId(), memory, null));
    }

    @DeleteMapping("/memories/{memoryId}")
    public AjaxResult forget(@PathVariable Long memoryId)
    {
        memories.delete(SecurityUtils.getUserId(), memoryId);
        return success();
    }

    @PostMapping("/session/{sessionId}/cancel")
    public AjaxResult cancel(@PathVariable Long sessionId)
    {
        Long userId = SecurityUtils.getUserId();
        assistant.resolveSession(userId, sessionId, null);
        runs.cancel(userId, sessionId);
        graphRuns.stop(userId, sessionId);
        pageRuns.stop(userId, sessionId);
        confirmations.cancelPendingForSession(userId, sessionId);
        messages.stopMessages(sessionId, userId);
        synchronizeCancelledConfirmations(userId, sessionId);
        return success();
    }

    private void synchronizeCancelledConfirmations(Long userId, Long sessionId)
    {
        for (BballAiAssistantMessage message : messages.selectMessagesBySessionId(sessionId))
        {
            if (!userId.equals(message.getUserId()) || !"assistant".equals(message.getRole())
                || message.getToolTraceJson() == null) continue;
            List<AssistantToolTrace> traces;
            try { traces = com.alibaba.fastjson2.JSON.parseArray(message.getToolTraceJson(), AssistantToolTrace.class); }
            catch (RuntimeException error) { continue; }
            if (traces == null) continue;
            boolean changed = false;
            for (AssistantToolTrace trace : traces)
            {
                if (trace == null || !"confirmation_required".equals(trace.status) || trace.confirmationId == null) continue;
                try
                {
                    AssistantToolConfirmation state = confirmations.findOwnedByUser(trace.confirmationId, userId);
                    if (!sessionId.equals(state.getSessionId())) continue;
                    if (AssistantToolConfirmation.PENDING.equals(state.getStatus()))
                    {
                        confirmations.cancelPending(trace.confirmationId, userId, sessionId);
                        state = confirmations.findOwnedByUser(trace.confirmationId, userId);
                    }
                    if (AssistantToolConfirmation.CANCELLED.equals(state.getStatus()))
                    {
                        trace.status = "stopped";
                        trace.confirmationStatus = AssistantToolConfirmation.CANCELLED;
                        trace.summary = "任务已停止，待确认操作已取消";
                        changed = true;
                    }
                }
                catch (hoop.ballshow.common.exception.ServiceException ignored)
                {
                    continue;
                }
            }
            if (changed)
            {
                message.setToolTraceJson(com.alibaba.fastjson2.JSON.toJSONString(traces));
                messages.updateMessage(message);
            }
        }
    }

    @PostMapping("/confirmations/{confirmationId}/cancel")
    public AjaxResult cancelConfirmationExecution(@PathVariable String confirmationId)
    {
        Long userId = SecurityUtils.getUserId();
        AssistantToolConfirmation owned = confirmations.findOwnedByUser(confirmationId, userId);
        if (!AssistantToolConfirmation.CONFIRMED.equals(owned.getStatus())
            || !"generate_player_report".equals(owned.getToolName())
            || !runs.cancelConfirmation(userId, owned.getSessionId(), confirmationId))
            throw new hoop.ballshow.common.exception.ServiceException("该任务当前未运行或已结束");
        return success();
    }

    @GetMapping("/confirmations/{confirmationId}/status")
    public AjaxResult confirmationExecutionStatus(@PathVariable String confirmationId)
    {
        Long userId = SecurityUtils.getUserId();
        AssistantToolConfirmation owned = confirmations.findOwnedByUser(confirmationId, userId);
        assistant.resolveSession(userId, owned.getSessionId(), null);
        AssistantToolTrace trace = findConfirmationTrace(owned);
        if (AssistantToolConfirmation.CONFIRMED.equals(owned.getStatus())
            && !runs.isActiveConfirmation(userId, owned.getSessionId(), confirmationId))
        {
            if (confirmations.markInterrupted(confirmationId, userId, owned.getSessionId()) == 1)
            {
                AssistantToolTrace interrupted = trace == null ? new AssistantToolTrace() : trace;
                interrupted.callId = interrupted.callId == null ? confirmationId : interrupted.callId;
                interrupted.name = interrupted.name == null ? owned.getToolName() : interrupted.name;
                interrupted.confirmationId = confirmationId;
                interrupted.confirmationStatus = AssistantToolConfirmation.INTERRUPTED;
                interrupted.status = "interrupted";
                interrupted.summary = "服务中断，执行结果待核验；请先查看已保存解读，再决定是否重新发起。";
                updateConfirmationTrace(owned, interrupted);
                trace = interrupted;
                owned.setStatus(AssistantToolConfirmation.INTERRUPTED);
            }
            else
            {
                owned = confirmations.findOwnedByUser(confirmationId, userId);
                trace = findConfirmationTrace(owned);
            }
        }
        return success(new DecisionResult(owned.getStatus(), trace));
    }

    @PostMapping("/confirmations/{confirmationId}/decision")
    public AjaxResult decide(@PathVariable String confirmationId, @RequestBody DecisionRequest request)
    {
        if (request == null || !("confirm".equals(request.decision) || "reject".equals(request.decision)))
            throw new hoop.ballshow.common.exception.ServiceException("操作决定无效");
        Long userId = SecurityUtils.getUserId();
        AssistantToolConfirmation owned = confirmations.findOwnedByUser(confirmationId, userId);
        assistant.resolveSession(userId, owned.getSessionId(), null);
        if ("graph_player_report".equals(owned.getToolName()))
            throw new hoop.ballshow.common.exception.ServiceException("请在当前解读步骤中确认");
        boolean confirm = "confirm".equals(request.decision);
        AssistantToolConfirmation resolved;
        AssistantToolTrace trace = null;
        if (confirm)
        {
            Set<String> permissions = SecurityUtils.getLoginUser().getPermissions();
            try (AssistantRunContext context = runs.openConfirmation(userId, owned.getSessionId(), confirmationId,
                permissions, ignored -> { }))
            {
                resolved = confirmations.decide(confirmationId, userId, owned.getSessionId(), true);
                AssistantToolTrace running = new AssistantToolTrace();
                running.callId = confirmationId;
                running.name = resolved.getToolName();
                running.confirmationId = confirmationId;
                running.confirmationStatus = AssistantToolConfirmation.CONFIRMED;
                running.status = "running";
                running.summary = "操作已确认，正在执行";
                updateConfirmationTrace(resolved, running);
                try
                {
                    trace = tools.executeConfirmed(resolved, context);
                }
                catch (RuntimeException error)
                {
                    AssistantToolTrace failed = failedTrace(resolved, error);
                    updateConfirmationTrace(resolved, failed);
                    return success(new DecisionResult(failed.confirmationStatus, failed));
                }
                confirmations.markExecuted(confirmationId, userId, owned.getSessionId());
                trace.confirmationStatus = AssistantToolConfirmation.EXECUTED;
            }
        }
        else
        {
            resolved = confirmations.decide(confirmationId, userId, owned.getSessionId(), false);
            trace = new AssistantToolTrace();
            trace.confirmationId = confirmationId;
            trace.confirmationStatus = resolved.getStatus();
            trace.status = "rejected";
            trace.summary = "用户拒绝了此操作";
        }
        updateConfirmationTrace(resolved, trace);
        return success(new DecisionResult(resolved.getStatus(), trace));
    }

    private AssistantToolTrace failedTrace(AssistantToolConfirmation confirmation, RuntimeException error)
    {
        AssistantToolTrace trace = new AssistantToolTrace();
        trace.confirmationId = confirmation.getConfirmationId();
        trace.confirmationStatus = AssistantToolConfirmation.FAILED;
        trace.callId = confirmation.getConfirmationId();
        trace.name = confirmation.getToolName();
        boolean cancelled = error instanceof java.util.concurrent.CancellationException;
        trace.status = cancelled ? "stopped" : "failed";
        trace.confirmationStatus = cancelled ? AssistantToolConfirmation.CANCELLED : AssistantToolConfirmation.FAILED;
        trace.summary = cancelled ? "任务已停止" : error instanceof hoop.ballshow.common.exception.ServiceException
            ? error.getMessage() : "工具执行失败，请稍后重试";
        return trace;
    }

    private void updateConfirmationTrace(AssistantToolConfirmation confirmation, AssistantToolTrace update)
    {
        List<BballAiAssistantMessage> sessionMessages = messages.selectMessagesBySessionId(confirmation.getSessionId());
        for (int index = sessionMessages.size() - 1; index >= 0; index--)
        {
            BballAiAssistantMessage message = sessionMessages.get(index);
            if (!"assistant".equals(message.getRole()) || message.getToolTraceJson() == null) continue;
            List<AssistantToolTrace> traces = com.alibaba.fastjson2.JSON.parseArray(
                message.getToolTraceJson(), AssistantToolTrace.class);
            if (traces == null) continue;
            boolean found = false;
            for (int traceIndex = 0; traceIndex < traces.size(); traceIndex++)
            {
                AssistantToolTrace existing = traces.get(traceIndex);
                if (existing != null && confirmation.getConfirmationId().equals(existing.confirmationId))
                {
                    update.callId = existing.callId;
                    if (update.name == null) update.name = existing.name;
                    if (update.label == null) update.label = existing.label;
                    if (update.argumentsJson == null) update.argumentsJson = existing.argumentsJson;
                    if (update.confirmationExpiresAt == null) update.confirmationExpiresAt = existing.confirmationExpiresAt;
                    traces.set(traceIndex, update);
                    found = true;
                    break;
                }
            }
            if (found)
            {
                message.setToolTraceJson(com.alibaba.fastjson2.JSON.toJSONString(traces));
                messages.updateMessage(message);
                return;
            }
        }
    }

    private AssistantToolTrace findConfirmationTrace(AssistantToolConfirmation confirmation)
    {
        List<BballAiAssistantMessage> sessionMessages = messages.selectMessagesBySessionId(confirmation.getSessionId());
        for (int index = sessionMessages.size() - 1; index >= 0; index--)
        {
            BballAiAssistantMessage message = sessionMessages.get(index);
            if (!"assistant".equals(message.getRole()) || message.getToolTraceJson() == null) continue;
            List<AssistantToolTrace> traces = com.alibaba.fastjson2.JSON.parseArray(
                message.getToolTraceJson(), AssistantToolTrace.class);
            if (traces == null) continue;
            for (AssistantToolTrace trace : traces)
                if (trace != null && confirmation.getConfirmationId().equals(trace.confirmationId)) return trace;
        }
        return null;
    }

    public static class DecisionRequest
    {
        public String decision;
    }

    public static class DecisionResult
    {
        public final String status;
        public final AssistantToolTrace tool;
        public DecisionResult(String status, AssistantToolTrace tool) { this.status = status; this.tool = tool; }
    }

    public static class Skill
    {
        public final String name;
        public final String label;
        public final String description;
        public Skill(AssistantToolCatalog.Definition definition)
        {
            name = definition.name;
            label = definition.label;
            description = definition.spec.function.description;
        }
    }
}
