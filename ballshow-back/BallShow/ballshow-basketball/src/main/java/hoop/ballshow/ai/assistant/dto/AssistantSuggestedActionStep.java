package hoop.ballshow.ai.assistant.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.io.Serializable;

@JsonIgnoreProperties(ignoreUnknown = true)
public class AssistantSuggestedActionStep implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String action;
    private String summary;
    private AssistantSuggestedActionPayload payload;

    public String getAction()
    {
        return action;
    }

    public void setAction(String action)
    {
        this.action = action;
    }

    public String getSummary()
    {
        return summary;
    }

    public void setSummary(String summary)
    {
        this.summary = summary;
    }

    public AssistantSuggestedActionPayload getPayload()
    {
        return payload;
    }

    public void setPayload(AssistantSuggestedActionPayload payload)
    {
        this.payload = payload;
    }
}
