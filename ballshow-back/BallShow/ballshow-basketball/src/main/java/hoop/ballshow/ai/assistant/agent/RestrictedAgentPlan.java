package hoop.ballshow.ai.assistant.agent;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public final class RestrictedAgentPlan implements Serializable
{
    private static final long serialVersionUID = 1L;

    private final String sceneKey;
    private final String summary;
    private final String assistantReply;
    private final List<AssistantActionStep> actions;
    private final List<String> followUpPrompts;

    private RestrictedAgentPlan(String sceneKey, String summary, String assistantReply,
                                List<AssistantActionStep> actions, List<String> followUpPrompts)
    {
        this.sceneKey = sceneKey;
        this.summary = summary;
        this.assistantReply = assistantReply;
        this.actions = normalizeActions(actions);
        this.followUpPrompts = normalizePrompts(followUpPrompts);
    }

    public static RestrictedAgentPlan of(String sceneKey, String summary, String assistantReply,
                                         List<AssistantActionStep> actions)
    {
        return new RestrictedAgentPlan(sceneKey, summary, assistantReply, actions,
            Collections.<String>emptyList());
    }

    public static RestrictedAgentPlan of(String sceneKey, String summary, String assistantReply,
                                         List<AssistantActionStep> actions, List<String> followUpPrompts)
    {
        return new RestrictedAgentPlan(sceneKey, summary, assistantReply, actions, followUpPrompts);
    }

    public String getSceneKey()
    {
        return sceneKey;
    }

    public String getSummary()
    {
        return summary;
    }

    public String getAssistantReply()
    {
        return assistantReply;
    }

    public List<AssistantActionStep> getActions()
    {
        return actions;
    }

    public List<String> getFollowUpPrompts()
    {
        return followUpPrompts;
    }

    private static List<AssistantActionStep> normalizeActions(List<AssistantActionStep> actions)
    {
        if (actions == null || actions.isEmpty())
        {
            return Collections.emptyList();
        }
        return Collections.unmodifiableList(new ArrayList<AssistantActionStep>(actions));
    }

    private static List<String> normalizePrompts(List<String> prompts)
    {
        if (prompts == null || prompts.isEmpty())
        {
            return Collections.emptyList();
        }
        return Collections.unmodifiableList(new ArrayList<String>(prompts));
    }
}
