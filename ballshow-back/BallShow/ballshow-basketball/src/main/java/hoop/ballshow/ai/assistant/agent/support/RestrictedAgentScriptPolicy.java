package hoop.ballshow.ai.assistant.agent.support;

import hoop.ballshow.ai.assistant.dto.AssistantAgentContext;
import hoop.ballshow.ai.assistant.dto.AssistantSuggestedScript;
import hoop.ballshow.ai.assistant.dto.AssistantSuggestedActionStep;

import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

public final class RestrictedAgentScriptPolicy
{
    private static final Set<String> PAGE_ACTIONS = Collections.unmodifiableSet(new HashSet<>(Arrays.asList(
        "navigate", "highlight", "scroll_into_view", "load_builtin_asset", "upload_user_asset",
        "set_form_value", "trigger_button", "wait_for_result", "read_result_summary",
        "read_result_evidence", "reset"
    )));

    private RestrictedAgentScriptPolicy()
    {
    }

    public static boolean canExecute(AssistantSuggestedScript script, AssistantAgentContext context)
    {
        if (script == null || script.getSteps() == null || script.getSteps().isEmpty() || context == null)
        {
            return false;
        }
        for (AssistantSuggestedActionStep step : script.getSteps())
        {
            if (step == null || !PAGE_ACTIONS.contains(step.getAction()))
            {
                return false;
            }
            if ("trigger_button".equals(step.getAction())
                && !RestrictedAgentActionFactory.isAuthorizedButton(step.getPayload(), context))
            {
                return false;
            }
        }
        return true;
    }
}
