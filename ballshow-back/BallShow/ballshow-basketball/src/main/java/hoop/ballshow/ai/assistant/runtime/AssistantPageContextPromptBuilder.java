package hoop.ballshow.ai.assistant.runtime;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext;
import hoop.ballshow.ai.assistant.dto.AssistantPageElementSummary;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class AssistantPageContextPromptBuilder
{
    public Map<String, Object> build(AssistantAgentContext context, String userPrompt)
    {
        Map<String, Object> promptContext = new HashMap<String, Object>();
        promptContext.put("route", context.getCurrentPage());
        promptContext.put("title", context.getCurrentPageTitle());
        List<AssistantPageElementSummary> elements = context.getPageElements() == null
            ? new ArrayList<AssistantPageElementSummary>()
            : new ArrayList<AssistantPageElementSummary>(context.getPageElements());
        if (userPrompt != null && !userPrompt.trim().isEmpty())
            elements.sort((left, right) -> Integer.compare(score(right, userPrompt), score(left, userPrompt)));

        List<Map<String, Object>> controls = new ArrayList<Map<String, Object>>();
        promptContext.put("controls", controls);
        int included = 0;
        for (AssistantPageElementSummary element : elements)
        {
            if (element == null) continue;
            Map<String, Object> control = new HashMap<String, Object>();
            control.put("key", element.getKey());
            control.put("label", element.getLabel());
            control.put("type", element.getControlType());
            control.put("autoExecute", element.getAutoExecute());
            List<String> options = element.getOptions();
            if (options != null && !options.isEmpty())
            {
                List<String> compactOptions = new ArrayList<String>();
                for (String option : options)
                {
                    if (compactOptions.size() == 6) break;
                    if (option != null && !option.trim().isEmpty())
                    {
                        String value = option.trim();
                        compactOptions.add(value.length() <= 40 ? value : value.substring(0, 40));
                    }
                }
                control.put("options", compactOptions);
            }
            controls.add(control);
            if (JSON.toJSONString(promptContext).length() > 10000)
            {
                controls.remove(controls.size() - 1);
                break;
            }
            included++;
        }
        promptContext.put("omittedControls", Math.max(0, elements.size() - included));
        return promptContext;
    }

    private int score(AssistantPageElementSummary element, String userPrompt)
    {
        if (element == null || userPrompt == null) return 0;
        String label = element.getLabel() == null ? "" : element.getLabel().trim();
        String key = element.getKey() == null ? "" : element.getKey().trim();
        return (!label.isEmpty() && userPrompt.contains(label)) || (!key.isEmpty() && userPrompt.contains(key)) ? 1 : 0;
    }
}
