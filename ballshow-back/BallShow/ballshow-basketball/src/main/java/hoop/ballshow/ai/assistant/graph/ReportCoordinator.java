package hoop.ballshow.ai.assistant.graph;

import hoop.ballshow.ai.assistant.graph.ReportGraphClient.Snapshot;
import hoop.ballshow.ai.assistant.mapper.AssistantGraphMapper;
import hoop.ballshow.ai.assistant.runtime.AssistantRunContext;
import hoop.ballshow.common.exception.ServiceException;
import java.util.UUID;
import java.util.function.Supplier;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

@Service
public class ReportCoordinator
{
    private final AssistantGraphMapper runs;
    private final ReportGraphClient graph;

    public ReportCoordinator(AssistantGraphMapper runs, ReportGraphClient graph)
    {
        this.runs = runs;
        this.graph = graph;
    }

    public Snapshot create(AssistantRunContext context, Long messageId, ReportTask task)
    {
        context.checkRunning();
        String id = UUID.randomUUID().toString();
        try
        {
            if (runs.create(id, context.userId, context.sessionId, messageId, task.encode(), task.workflow + "-v1") != 1)
                throw new ServiceException("消息不属于当前会话");
        }
        catch (DuplicateKeyException conflict)
        {
            throw new ServiceException("请先继续或停止当前会话中的任务");
        }
        return synchronize(context, id);
    }

    public Snapshot synchronize(AssistantRunContext context, String id)
    {
        context.checkRunning();
        Snapshot local = runs.owned(id, context.userId, context.sessionId);
        if (local == null) throw new ServiceException("任务不存在");
        if (local.revision >= 0 && local.step == null) return local;
        Snapshot next = local.revision < 0 ? graph.start(local.runId,
            com.alibaba.fastjson2.JSON.parseObject(runs.state(local), ReportTask.class).workflow) : graph.read(local.runId);
        String outcome = local.revision < 0 ? null : runs.completedOutcome(local);
        if (next.revision == local.revision)
        {
            if (!local.interruptId.equals(next.interruptId)) throw new ServiceException("任务中断位置不一致");
            if (outcome == null) return local;
            next = graph.advance(local, outcome);
        }
        if (next.revision != local.revision + 1 || (local.revision >= 0 && !next.outcome.equals(outcome)))
            throw new ServiceException("任务记录待核对，已暂停推进");
        if (runs.project(next, local.revision) != 1) throw new ServiceException("任务已更新，请刷新");
        return next;
    }

    Snapshot execute(AssistantRunContext context, Snapshot expected, ReportTask task, boolean tool, Supplier<String> action)
    {
        UUID event = UUID.randomUUID();
        Snapshot current = synchronize(context, expected.runId);
        if (current.step == null || current.revision != expected.revision
            || !current.interruptId.equals(expected.interruptId) || !current.step.equals(expected.step))
            throw new ServiceException("步骤已失效，请刷新任务");
        int cost = tool ? 1 : 0;
        try
        {
            if (runs.claim(current, event.toString(), cost) != 1)
                throw new ServiceException("步骤已变化或执行预算不足");
        }
        catch (DuplicateKeyException duplicate)
        {
            throw new ServiceException("该步骤已领取，请先核对执行结果");
        }
        context.checkRunning();
        String outcome;
        try { outcome = action.get(); }
        catch (RuntimeException error)
        {
            outcome = context.isCancelled() ? "cancelled" : "failed";
            task.error = error instanceof ServiceException ? error.getMessage() : "执行异常，请核对已保存的解读";
        }
        if (runs.complete(current, event.toString(), cost, outcome, task.reportId, task.encode()) < 1)
            throw new ServiceException("执行结果待核对");
        return synchronize(context, current.runId);
    }

}
