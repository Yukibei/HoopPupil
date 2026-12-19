package hoop.ballshow.ai.assistant.domain;

import com.fasterxml.jackson.annotation.JsonFormat;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.io.Serializable;
import java.util.Date;

public class BballAiAssistantMessage implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long messageId;
    private Long sessionId;
    private Long userId;
    private String role;
    private String content;
    private String modelName;
    private String streamStatus;
    private String errorMessage;
    private String toolTraceJson;

    public String getToolTraceJson() { return toolTraceJson; }
    public void setToolTraceJson(String toolTraceJson) { this.toolTraceJson = toolTraceJson; }
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;

    public Long getMessageId()
    {
        return messageId;
    }

    public void setMessageId(Long messageId)
    {
        this.messageId = messageId;
    }

    public Long getSessionId()
    {
        return sessionId;
    }

    public void setSessionId(Long sessionId)
    {
        this.sessionId = sessionId;
    }

    public Long getUserId()
    {
        return userId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
    }

    public String getRole()
    {
        return role;
    }

    public void setRole(String role)
    {
        this.role = role;
    }

    public String getContent()
    {
        return content;
    }

    public void setContent(String content)
    {
        this.content = content;
    }

    public String getModelName()
    {
        return modelName;
    }

    public void setModelName(String modelName)
    {
        this.modelName = modelName;
    }

    public String getStreamStatus()
    {
        return streamStatus;
    }

    public void setStreamStatus(String streamStatus)
    {
        this.streamStatus = streamStatus;
    }

    public String getErrorMessage()
    {
        return errorMessage;
    }

    public void setErrorMessage(String errorMessage)
    {
        this.errorMessage = errorMessage;
    }

    public Date getCreateTime()
    {
        return createTime;
    }

    public void setCreateTime(Date createTime)
    {
        this.createTime = createTime;
    }

    @Override
    public String toString()
    {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
            .append("messageId", messageId)
            .append("sessionId", sessionId)
            .append("role", role)
            .append("streamStatus", streamStatus)
            .toString();
    }
}
