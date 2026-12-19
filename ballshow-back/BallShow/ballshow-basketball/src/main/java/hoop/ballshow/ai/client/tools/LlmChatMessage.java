package hoop.ballshow.ai.client.tools;

import com.alibaba.fastjson2.annotation.JSONField;
import java.util.List;

public class LlmChatMessage
{
    public String role;
    public String content;
    @JSONField(name = "tool_call_id")
    public String toolCallId;
    @JSONField(name = "tool_calls")
    public List<ToolCall> toolCalls;
    @JSONField(name = "reasoning_content")
    public String reasoningContent;

    public static LlmChatMessage text(String role, String content)
    {
        LlmChatMessage message = new LlmChatMessage();
        message.role = role;
        message.content = content;
        return message;
    }

    public static LlmChatMessage tool(String callId, String result)
    {
        LlmChatMessage message = text("tool", result);
        message.toolCallId = callId;
        return message;
    }

    public static class ToolCall
    {
        public String id;
        public String type;
        public Function function;
    }

    public static class Function
    {
        public String name;
        public String arguments;
    }
}
