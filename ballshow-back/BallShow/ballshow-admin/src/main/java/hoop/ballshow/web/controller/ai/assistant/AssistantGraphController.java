package hoop.ballshow.web.controller.ai.assistant;

import hoop.ballshow.ai.assistant.graph.ReportWorkflow;
import hoop.ballshow.ai.assistant.runtime.AssistantRunContext;
import hoop.ballshow.ai.assistant.runtime.AssistantRunRegistry;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.SecurityUtils;
import javax.annotation.Resource;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/ai/assistant/session/{sessionId}/runs")
@PreAuthorize("@ss.hasPermi('ai:assistant:chat')")
public class AssistantGraphController extends BaseController
{
    @Resource private ReportWorkflow workflow;
    @Resource private AssistantRunRegistry registry;

    private AssistantRunContext open(Long sessionId)
    {
        return registry.open(SecurityUtils.getUserId(), sessionId,
            SecurityUtils.getLoginUser().getPermissions(), trace -> { });
    }

    @GetMapping("/active")
    public AjaxResult active(@PathVariable("sessionId") Long sessionId)
    {
        try (AssistantRunContext context = open(sessionId))
        {
            return success(workflow.latest(context));
        }
    }

    @PostMapping("/{runId}/events")
    public AjaxResult submit(@PathVariable("sessionId") Long sessionId, @PathVariable("runId") String runId,
                             @RequestBody Answer answer)
    {
        if (answer.revision == null || answer.value == null || answer.value.length() > 500)
            throw new ServiceException("步骤参数无效");
        try (AssistantRunContext context = open(sessionId))
        {
            return success(workflow.event(context, runId, answer.revision, answer.value));
        }
    }

    public static class Answer
    {
        public Integer revision;
        public String value;
    }
}
