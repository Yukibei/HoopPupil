package hoop.ballshow.ai.assistant.agent;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext;
import hoop.ballshow.ai.assistant.dto.AssistantPageElementSummary;
import hoop.ballshow.ai.assistant.dto.AssistantSuggestedActionPayload;
import hoop.ballshow.ai.assistant.dto.AssistantSuggestedActionStep;
import hoop.ballshow.common.exception.ServiceException;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class BrowserPageActionPlanner
{
    private static final int MAX_PLAN_LENGTH = 6000;
    private static final int MAX_STEPS = 12;
    private static final List<String> ALLOWED_ACTIONS = Arrays.asList(
        "navigate", "set_form_value", "trigger_button", "highlight", "scroll_into_view");
    private static final List<String> FIELD_TYPES = Arrays.asList(
        "text", "search", "email", "number", "date", "time", "datetime-local", "url", "tel",
        "month", "week", "range", "textarea", "select", "contenteditable", "checkbox", "radio", "switch");
    private final ObjectMapper json = new ObjectMapper();

    public List<AssistantActionStep> plan(String actionsJson, AssistantAgentContext context)
    {
        if (actionsJson == null || actionsJson.length() > MAX_PLAN_LENGTH || context == null
            || (isEmpty(context.getPages()) && isEmpty(context.getPageElements())))
        {
            throw new ServiceException("当前助手上下文没有可执行页面或控件");
        }

        List<AssistantSuggestedActionStep> proposed = parse(actionsJson);
        if (proposed.isEmpty() || proposed.size() > MAX_STEPS)
        {
            throw new ServiceException("页面操作步骤为空或超过数量限制");
        }

        Map<String, AssistantPageElementSummary> elements = new HashMap<String, AssistantPageElementSummary>();
        for (AssistantPageElementSummary element : context.getPageElements())
        {
            if (element != null && element.getKey() != null) elements.put(element.getKey(), element);
        }

        List<AssistantActionStep> actions = new ArrayList<AssistantActionStep>();
        int index = 1;
        boolean hasCommitAction = false;
        for (AssistantSuggestedActionStep step : proposed)
        {
            if (step == null || step.getPayload() == null || !ALLOWED_ACTIONS.contains(step.getAction()))
                throw new ServiceException("页面操作类型无效");
            AssistantSuggestedActionPayload payload = step.getPayload();
            if ("navigate".equals(step.getAction()))
            {
                String route = payload.getRoute() == null ? "" : payload.getRoute().trim();
                if (proposed.size() != 1 || !isKnownRoute(route, context.getPages()))
                    throw new ServiceException("跳转目标不在当前项目页面目录中");
                String summary = step.getSummary() == null || step.getSummary().trim().isEmpty()
                    ? "打开" + route : step.getSummary().trim();
                if (summary.length() > 100) summary = summary.substring(0, 100);
                actions.add(AssistantActionStep.of("browser-page-" + index, "navigate", summary,
                    AssistantActionPayload.navigate("browser-page", route)));
                continue;
            }
            if (isEmpty(context.getPageElements()))
                throw new ServiceException("当前页面没有可用控件，无法生成页面操作步骤");
            String key = "set_form_value".equals(step.getAction()) ? payload.getFieldKey()
                : "trigger_button".equals(step.getAction()) ? payload.getButtonKey()
                : payload.getTargetKey();
            AssistantPageElementSummary element = elements.get(key);
            if (element == null) throw new ServiceException("操作目标不在当前页面控件清单中");

            AssistantActionPayload actionPayload;
            if ("set_form_value".equals(step.getAction()))
            {
                if (!FIELD_TYPES.contains(element.getControlType()) || payload.getValue() == null
                    || payload.getValue().length() > 1000)
                    throw new ServiceException("填写目标或字段值无效");
                if ("select".equals(element.getControlType()) && (element.getOptions() == null
                    || element.getOptions().stream().noneMatch(option -> option != null
                        && option.equalsIgnoreCase(payload.getValue()))))
                    throw new ServiceException("下拉框的值不在当前可选项中");
                actionPayload = AssistantActionPayload.field("browser-page", key, payload.getValue());
            }
            else if ("trigger_button".equals(step.getAction()))
            {
                if (hasCommitAction || index != proposed.size()
                    || !Arrays.asList("button", "link", "tab").contains(element.getControlType()))
                    throw new ServiceException("操作目标不是可触发的页面控件");
                hasCommitAction = true;
                actionPayload = AssistantActionPayload.button("browser-page", key);
            }
            else
            {
                actionPayload = AssistantActionPayload.target("browser-page", key);
            }
            String summary = step.getSummary() == null || step.getSummary().trim().isEmpty()
                ? step.getAction() : step.getSummary().trim();
            if (summary.length() > 100) summary = summary.substring(0, 100);
            actions.add(AssistantActionStep.of("browser-page-" + index++, step.getAction(), summary, actionPayload));
        }
        return actions;
    }

    private boolean isKnownRoute(String route, List<AssistantAgentContext.AssistantPageSummary> pages)
    {
        return route.length() <= 255 && pages != null && pages.stream().anyMatch(page -> page != null
            && page.getRoute() != null && route.equals(page.getRoute().trim()));
    }

    private boolean isEmpty(List<?> values)
    {
        return values == null || values.isEmpty();
    }

    private List<AssistantSuggestedActionStep> parse(String actionsJson)
    {
        try
        {
            List<AssistantSuggestedActionStep> steps = json.readValue(actionsJson,
                new TypeReference<List<AssistantSuggestedActionStep>>() { });
            return steps == null ? new ArrayList<AssistantSuggestedActionStep>() : steps;
        }
        catch (IOException error)
        {
            throw new ServiceException("页面操作步骤格式无效");
        }
    }
}
