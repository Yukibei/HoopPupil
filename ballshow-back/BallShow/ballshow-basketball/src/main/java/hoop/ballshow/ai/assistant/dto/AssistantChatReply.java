package hoop.ballshow.ai.assistant.dto;

import hoop.ballshow.ai.assistant.agent.AssistantActionStep;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantSession;

import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

public class AssistantChatReply implements Serializable
{
    private static final long serialVersionUID = 1L;

    private BballAiAssistantSession session;
    private BballAiAssistantMessage userMessage;
    private BballAiAssistantMessage assistantMessage;
    private String sceneKey;
    private String planSummary;
    private List<AssistantActionStep> actions = new ArrayList<AssistantActionStep>();
    private List<String> followUpPrompts = new ArrayList<String>();

    public BballAiAssistantSession getSession()
    {
        return session;
    }

    public void setSession(BballAiAssistantSession session)
    {
        this.session = session;
    }

    public BballAiAssistantMessage getUserMessage()
    {
        return userMessage;
    }

    public void setUserMessage(BballAiAssistantMessage userMessage)
    {
        this.userMessage = userMessage;
    }

    public BballAiAssistantMessage getAssistantMessage()
    {
        return assistantMessage;
    }

    public void setAssistantMessage(BballAiAssistantMessage assistantMessage)
    {
        this.assistantMessage = assistantMessage;
    }

    public String getPlanSummary()
    {
        return planSummary;
    }

    public String getSceneKey()
    {
        return sceneKey;
    }

    public void setSceneKey(String sceneKey)
    {
        this.sceneKey = sceneKey;
    }

    public void setPlanSummary(String planSummary)
    {
        this.planSummary = planSummary;
    }

    public List<AssistantActionStep> getActions()
    {
        return actions;
    }

    public void setActions(List<AssistantActionStep> actions)
    {
        this.actions = actions;
    }

    public List<String> getFollowUpPrompts()
    {
        return followUpPrompts;
    }

    public void setFollowUpPrompts(List<String> followUpPrompts)
    {
        this.followUpPrompts = followUpPrompts;
    }
}
