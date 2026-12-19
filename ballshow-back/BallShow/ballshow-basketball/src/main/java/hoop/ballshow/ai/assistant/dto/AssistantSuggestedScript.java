package hoop.ballshow.ai.assistant.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.io.Serializable;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class AssistantSuggestedScript implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String scriptKey;
    private String goal;
    private List<AssistantSuggestedActionStep> steps;

    public String getScriptKey()
    {
        return scriptKey;
    }

    public void setScriptKey(String scriptKey)
    {
        this.scriptKey = scriptKey;
    }

    public String getGoal()
    {
        return goal;
    }

    public void setGoal(String goal)
    {
        this.goal = goal;
    }

    public List<AssistantSuggestedActionStep> getSteps()
    {
        return steps;
    }

    public void setSteps(List<AssistantSuggestedActionStep> steps)
    {
        this.steps = steps;
    }
}
