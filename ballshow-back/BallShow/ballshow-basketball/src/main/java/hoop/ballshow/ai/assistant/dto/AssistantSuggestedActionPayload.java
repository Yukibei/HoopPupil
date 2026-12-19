package hoop.ballshow.ai.assistant.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.io.Serializable;

@JsonIgnoreProperties(ignoreUnknown = true)
public class AssistantSuggestedActionPayload implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String pageKey;
    private String route;
    private String targetKey;
    private String fieldKey;
    private String value;
    private String assetKey;
    private String buttonKey;
    private String attachmentId;
    private String fileName;

    public String getPageKey()
    {
        return pageKey;
    }

    public void setPageKey(String pageKey)
    {
        this.pageKey = pageKey;
    }

    public String getRoute()
    {
        return route;
    }

    public void setRoute(String route)
    {
        this.route = route;
    }

    public String getTargetKey()
    {
        return targetKey;
    }

    public void setTargetKey(String targetKey)
    {
        this.targetKey = targetKey;
    }

    public String getFieldKey()
    {
        return fieldKey;
    }

    public void setFieldKey(String fieldKey)
    {
        this.fieldKey = fieldKey;
    }

    public String getValue()
    {
        return value;
    }

    public void setValue(String value)
    {
        this.value = value;
    }

    public String getAssetKey()
    {
        return assetKey;
    }

    public void setAssetKey(String assetKey)
    {
        this.assetKey = assetKey;
    }

    public String getButtonKey()
    {
        return buttonKey;
    }

    public void setButtonKey(String buttonKey)
    {
        this.buttonKey = buttonKey;
    }

    public String getAttachmentId()
    {
        return attachmentId;
    }

    public void setAttachmentId(String attachmentId)
    {
        this.attachmentId = attachmentId;
    }

    public String getFileName()
    {
        return fileName;
    }

    public void setFileName(String fileName)
    {
        this.fileName = fileName;
    }
}
