package hoop.ballshow.ai.assistant.agent;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.io.Serializable;

@JsonInclude(JsonInclude.Include.NON_NULL)
public final class AssistantActionPayload implements Serializable
{
    private static final long serialVersionUID = 1L;

    private final String pageKey;
    private final String route;
    private final String targetKey;
    private final String fieldKey;
    private final String value;
    private final String assetKey;
    private final String buttonKey;
    private final String attachmentId;
    private final String fileName;

    private AssistantActionPayload(String pageKey, String route, String targetKey, String fieldKey, String value,
                                   String assetKey, String buttonKey, String attachmentId, String fileName)
    {
        this.pageKey = pageKey;
        this.route = route;
        this.targetKey = targetKey;
        this.fieldKey = fieldKey;
        this.value = value;
        this.assetKey = assetKey;
        this.buttonKey = buttonKey;
        this.attachmentId = attachmentId;
        this.fileName = fileName;
    }

    public static AssistantActionPayload navigate(String pageKey, String route)
    {
        return new AssistantActionPayload(pageKey, route, null, null, null, null, null, null, null);
    }

    public static AssistantActionPayload target(String pageKey, String targetKey)
    {
        return new AssistantActionPayload(pageKey, null, targetKey, null, null, null, null, null, null);
    }

    public static AssistantActionPayload asset(String pageKey, String assetKey)
    {
        return new AssistantActionPayload(pageKey, null, null, null, null, assetKey, null, null, null);
    }

    public static AssistantActionPayload field(String pageKey, String fieldKey, String value)
    {
        return new AssistantActionPayload(pageKey, null, null, fieldKey, value, null, null, null, null);
    }

    public static AssistantActionPayload button(String pageKey, String buttonKey)
    {
        return new AssistantActionPayload(pageKey, null, null, null, null, null, buttonKey, null, null);
    }

    public static AssistantActionPayload uploadUserAsset(String pageKey, String attachmentId, String fileName)
    {
        return new AssistantActionPayload(pageKey, null, null, null, null, null, null, attachmentId, fileName);
    }

    public static AssistantActionPayload of(String pageKey, String route, String targetKey, String fieldKey,
                                            String value, String assetKey, String buttonKey)
    {
        return new AssistantActionPayload(pageKey, route, targetKey, fieldKey, value, assetKey, buttonKey, null, null);
    }

    public static AssistantActionPayload of(String pageKey, String route, String targetKey, String fieldKey,
                                            String value, String assetKey, String buttonKey, String attachmentId,
                                            String fileName)
    {
        return new AssistantActionPayload(pageKey, route, targetKey, fieldKey, value, assetKey, buttonKey,
            attachmentId, fileName);
    }

    public String getPageKey()
    {
        return pageKey;
    }

    public String getRoute()
    {
        return route;
    }

    public String getTargetKey()
    {
        return targetKey;
    }

    public String getFieldKey()
    {
        return fieldKey;
    }

    public String getValue()
    {
        return value;
    }

    public String getAssetKey()
    {
        return assetKey;
    }

    public String getButtonKey()
    {
        return buttonKey;
    }

    public String getAttachmentId()
    {
        return attachmentId;
    }

    public String getFileName()
    {
        return fileName;
    }
}
