package hoop.ballshow.ai.client.tools;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.annotation.JSONField;
import hoop.ballshow.common.exception.ServiceException;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import javax.annotation.Resource;
import java.util.List;

@Component
public class ToolChatTransport
{
    @Resource
    private RestTemplate restTemplate;

    public LlmChatMessage complete(String endpoint, String apiKey, String model, int maxTokens,
                                   List<LlmChatMessage> messages, List<LlmToolSpec> tools)
    {
        if (apiKey == null || apiKey.trim().isEmpty())
        {
            throw new ServiceException("模型密钥未配置，无法执行智能体任务");
        }
        Request body = new Request();
        body.model = model;
        body.enableThinking = model != null && model.startsWith("qwen") ? Boolean.FALSE : null;
        body.maxTokens = maxTokens;
        body.messages = messages;
        body.tools = tools.isEmpty() ? null : tools;
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(apiKey);
        String response = restTemplate.postForObject(endpoint,
            new HttpEntity<>(JSON.toJSONString(body), headers), String.class);
        Response parsed = JSON.parseObject(response, Response.class);
        if (parsed == null || parsed.choices == null || parsed.choices.isEmpty()
            || parsed.choices.get(0) == null || parsed.choices.get(0).message == null)
        {
            throw new ServiceException("模型未返回有效的智能体响应");
        }
        Choice choice = parsed.choices.get(0);
        if ("length".equals(choice.finishReason))
        {
            throw new ServiceException("模型输出超过长度限制，请缩小本次任务范围");
        }
        LlmChatMessage message = choice.message;
        if (!"assistant".equals(message.role)) throw new ServiceException("模型返回了无效的消息角色");
        if (message.toolCalls != null)
        {
            java.util.Set<String> ids = new java.util.HashSet<>();
            for (LlmChatMessage.ToolCall call : message.toolCalls)
            {
                if (call == null || call.id == null || call.id.trim().isEmpty() || !ids.add(call.id)
                    || !"function".equals(call.type) || call.function == null
                    || call.function.name == null || call.function.name.trim().isEmpty()
                    || call.function.arguments == null)
                    throw new ServiceException("模型返回了不完整或重复的工具调用，请重试");
            }
        }
        return message;
    }

    public static class Request
    {
        public String model;
        @JSONField(name = "enable_thinking")
        public Boolean enableThinking;
        @JSONField(name = "max_tokens")
        public int maxTokens;
        public List<LlmChatMessage> messages;
        public List<LlmToolSpec> tools;
        @JSONField(name = "parallel_tool_calls")
        public boolean parallelToolCalls = false;
        public double temperature = 0.2;
    }

    public static class Response
    {
        public List<Choice> choices;
    }

    public static class Choice
    {
        public LlmChatMessage message;
        @JSONField(name = "finish_reason")
        public String finishReason;
    }
}
