package hoop.ballshow.ai.assistant.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.io.Serializable;

@JsonIgnoreProperties(ignoreUnknown = true)
public class AssistantChatRequest implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long sessionId;
    private String assistantCode;
    private String content;
    private AssistantAgentContext agentContext;
    private Long resumeMessageId;

    public Long getSessionId()
    {
        return sessionId;
    }

    public void setSessionId(Long sessionId)
    {
        this.sessionId = sessionId;
    }

    public String getAssistantCode()
    {
        return assistantCode;
    }

    public void setAssistantCode(String assistantCode)
    {
        this.assistantCode = assistantCode;
    }

    public String getContent()
    {
        return content;
    }

    public void setContent(String content)
    {
        this.content = content;
    }

    public AssistantAgentContext getAgentContext()
    {
        return agentContext;
    }

    public void setAgentContext(AssistantAgentContext agentContext)
    {
        this.agentContext = agentContext;
    }

    public Long getResumeMessageId()
    {
        return resumeMessageId;
    }

    public void setResumeMessageId(Long resumeMessageId)
    {
        this.resumeMessageId = resumeMessageId;
    }
}
