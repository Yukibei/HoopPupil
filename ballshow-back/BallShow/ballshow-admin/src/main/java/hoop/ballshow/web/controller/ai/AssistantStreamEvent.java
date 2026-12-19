package hoop.ballshow.web.controller.ai;

import com.fasterxml.jackson.annotation.JsonInclude;
import hoop.ballshow.ai.assistant.agent.AssistantActionPayload;
import hoop.ballshow.ai.assistant.agent.AssistantActionStep;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantSession;

import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
final class AssistantStreamEvent
{
    private final String type;
    private final Long sessionId;
    private final String title;
    private final String content;
    private final String summary;
    private final String actionId;
    private final String kind;
    private final AssistantActionPayload payload;
    private final String sessionTitle;
    private final Long messageId;
    private final String modelName;
    private final String preview;
    private final String message;
    private final List<String> followUpPrompts;

    private AssistantStreamEvent(Builder builder)
    {
        this.type = builder.type;
        this.sessionId = builder.sessionId;
        this.title = builder.title;
        this.content = builder.content;
        this.summary = builder.summary;
        this.actionId = builder.actionId;
        this.kind = builder.kind;
        this.payload = builder.payload;
        this.sessionTitle = builder.sessionTitle;
        this.messageId = builder.messageId;
        this.modelName = builder.modelName;
        this.preview = builder.preview;
        this.message = builder.message;
        this.followUpPrompts = builder.followUpPrompts;
    }

    static AssistantStreamEvent session(BballAiAssistantSession session)
    {
        return builder("session")
            .sessionId(session == null ? null : session.getSessionId())
            .title(session == null ? null : session.getTitle())
            .build();
    }

    static AssistantStreamEvent delta(String content)
    {
        return builder("delta")
            .content(content)
            .build();
    }

    static AssistantStreamEvent plan(String summary)
    {
        return builder("plan")
            .summary(summary)
            .build();
    }

    static AssistantStreamEvent action(AssistantActionStep action)
    {
        return builder("action")
            .summary(action == null ? null : action.getSummary())
            .actionId(action == null ? null : action.getActionId())
            .kind(action == null ? null : action.getKind())
            .payload(action == null ? null : action.getPayload())
            .build();
    }

    static AssistantStreamEvent done(BballAiAssistantSession session, BballAiAssistantMessage message,
                                      List<String> followUpPrompts)
    {
        return builder("done")
            .sessionId(session == null ? null : session.getSessionId())
            .sessionTitle(session == null ? null : session.getTitle())
            .messageId(message == null ? null : message.getMessageId())
            .modelName(message == null ? null : message.getModelName())
            .preview(session == null ? null : session.getLastMessagePreview())
            .followUpPrompts(followUpPrompts != null && !followUpPrompts.isEmpty() ? followUpPrompts : null)
            .build();
    }

    static AssistantStreamEvent error(String message)
    {
        return builder("error")
            .message(message)
            .build();
    }

    private static Builder builder(String type)
    {
        return new Builder(type);
    }

    public String getType()
    {
        return type;
    }

    public Long getSessionId()
    {
        return sessionId;
    }

    public String getTitle()
    {
        return title;
    }

    public String getContent()
    {
        return content;
    }

    public String getSummary()
    {
        return summary;
    }

    public String getActionId()
    {
        return actionId;
    }

    public String getKind()
    {
        return kind;
    }

    public AssistantActionPayload getPayload()
    {
        return payload;
    }

    public String getSessionTitle()
    {
        return sessionTitle;
    }

    public Long getMessageId()
    {
        return messageId;
    }

    public String getModelName()
    {
        return modelName;
    }

    public String getPreview()
    {
        return preview;
    }

    public String getMessage()
    {
        return message;
    }

    public List<String> getFollowUpPrompts()
    {
        return followUpPrompts;
    }

    static final class Builder
    {
        private final String type;
        private Long sessionId;
        private String title;
        private String content;
        private String summary;
        private String actionId;
        private String kind;
        private AssistantActionPayload payload;
        private String sessionTitle;
        private Long messageId;
        private String modelName;
        private String preview;
        private String message;
        private List<String> followUpPrompts;

        private Builder(String type)
        {
            this.type = type;
        }

        private Builder sessionId(Long sessionId)
        {
            this.sessionId = sessionId;
            return this;
        }

        private Builder title(String title)
        {
            this.title = title;
            return this;
        }

        private Builder content(String content)
        {
            this.content = content;
            return this;
        }

        private Builder summary(String summary)
        {
            this.summary = summary;
            return this;
        }

        private Builder actionId(String actionId)
        {
            this.actionId = actionId;
            return this;
        }

        private Builder kind(String kind)
        {
            this.kind = kind;
            return this;
        }

        private Builder payload(AssistantActionPayload payload)
        {
            this.payload = payload;
            return this;
        }

        private Builder sessionTitle(String sessionTitle)
        {
            this.sessionTitle = sessionTitle;
            return this;
        }

        private Builder messageId(Long messageId)
        {
            this.messageId = messageId;
            return this;
        }

        private Builder modelName(String modelName)
        {
            this.modelName = modelName;
            return this;
        }

        private Builder preview(String preview)
        {
            this.preview = preview;
            return this;
        }

        private Builder message(String message)
        {
            this.message = message;
            return this;
        }

        private Builder followUpPrompts(List<String> followUpPrompts)
        {
            this.followUpPrompts = followUpPrompts;
            return this;
        }

        private AssistantStreamEvent build()
        {
            return new AssistantStreamEvent(this);
        }
    }
}
