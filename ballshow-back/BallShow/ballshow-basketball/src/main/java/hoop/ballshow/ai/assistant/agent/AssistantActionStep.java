package hoop.ballshow.ai.assistant.agent;

import java.io.Serializable;

public final class AssistantActionStep implements Serializable
{
    private static final long serialVersionUID = 1L;

    private final String actionId;
    private final String kind;
    private final String summary;
    private final AssistantActionPayload payload;

    private AssistantActionStep(String actionId, String kind, String summary, AssistantActionPayload payload)
    {
        this.actionId = actionId;
        this.kind = kind;
        this.summary = summary;
        this.payload = payload;
    }

    public static AssistantActionStep of(String actionId, String kind, String summary, AssistantActionPayload payload)
    {
        return new AssistantActionStep(actionId, kind, summary, payload);
    }

    public String getActionId()
    {
        return actionId;
    }

    public String getKind()
    {
        return kind;
    }

    public String getSummary()
    {
        return summary;
    }

    public AssistantActionPayload getPayload()
    {
        return payload;
    }
}
