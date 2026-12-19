package hoop.ballshow.ai.assistant.graph;

import hoop.ballshow.ai.assistant.agent.AssistantActionStep;
import hoop.ballshow.ai.assistant.mapper.AssistantPageMapper;
import hoop.ballshow.common.exception.ServiceException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import javax.annotation.Resource;
import org.springframework.stereotype.Service;

@Service
public class PageWorkflow
{
    @Resource private AssistantPageMapper pages;
    @Resource private ReportGraphClient graph;

    public List<AssistantActionStep> prepare(Long user, Long session, List<AssistantActionStep> actions)
    {
        if (actions.isEmpty()) return actions;
        String id = begin(user, session, actions.size());
        List<AssistantActionStep> steps = new ArrayList<>();
        for (AssistantActionStep action : actions)
        {
            String ticket = "page:" + id + ":" + steps.size();
            steps.add(AssistantActionStep.of(ticket, action.getKind(), action.getSummary(), action.getPayload()));
        }
        return steps;
    }

    public String begin(Long user, Long session, int count)
    {
        String id = UUID.randomUUID().toString();
        graph.start(id, "pages");
        pages.stop(user, session);
        pages.create(id, user, session, count);
        return id;
    }

    public void accept(Long user, UUID runId, int revision, String operation)
    {
        String id = runId.toString();
        boolean claim = "claim".equals(operation);
        if (!claim && !"ok".equals(operation) && !"failed".equals(operation) && !"manual".equals(operation))
            throw new ServiceException("无效的页面回执");
        if (pages.change(id, user, revision, claim ? "ready" : "claimed", claim ? "claimed" : "sending") != 1)
            throw new ServiceException("页面步骤已领取、过期或顺序不符");
        ReportGraphClient.Snapshot s = graph.read(id);
        if (!"page_action".equals(s.step) || s.revision != revision) throw new ServiceException("页面任务状态不一致");
        if (claim) return;
        String outcome = "ok".equals(operation) ? (revision + 1 == pages.count(id) ? "done" : "next") : operation;
        ReportGraphClient.Snapshot next = graph.advance(s, outcome);
        if (pages.finish(id, revision, next.step == null ? outcome : "ready") != 1)
            throw new ServiceException("页面任务已停止");
    }
}
