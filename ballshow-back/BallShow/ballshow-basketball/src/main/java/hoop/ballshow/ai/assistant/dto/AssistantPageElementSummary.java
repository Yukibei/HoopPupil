package hoop.ballshow.ai.assistant.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.io.Serializable;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class AssistantPageElementSummary implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String key;
    private String label;
    private String controlType;
    private List<String> options;
    private Boolean disabled;
    private Boolean autoExecute;

    public String getKey()
    {
        return key;
    }

    public void setKey(String key)
    {
        this.key = key;
    }

    public String getLabel()
    {
        return label;
    }

    public void setLabel(String label)
    {
        this.label = label;
    }

    public String getControlType()
    {
        return controlType;
    }

    public void setControlType(String controlType)
    {
        this.controlType = controlType;
    }

    public List<String> getOptions()
    {
        return options;
    }

    public void setOptions(List<String> options)
    {
        this.options = options;
    }

    public Boolean getDisabled()
    {
        return disabled;
    }

    public void setDisabled(Boolean disabled)
    {
        this.disabled = disabled;
    }

    public Boolean getAutoExecute()
    {
        return autoExecute;
    }

    public void setAutoExecute(Boolean autoExecute)
    {
        this.autoExecute = autoExecute;
    }
}
