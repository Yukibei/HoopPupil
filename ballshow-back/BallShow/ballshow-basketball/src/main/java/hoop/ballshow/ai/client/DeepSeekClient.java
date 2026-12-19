package hoop.ballshow.ai.client;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import javax.annotation.Resource;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * DeepSeek 聊天客户端。
 */
@Component
public class DeepSeekClient implements LlmClient
{
    private static final Logger log = LoggerFactory.getLogger(DeepSeekClient.class);

    private static final String API_URL = "https://api.deepseek.com/v1/chat/completions";

    private static final String REPORT_SYSTEM_PROMPT =
        "你是一位资深 NBA / 职业篮球球探分析师，精通球员技术统计解读、战术适配性评估和潜力研判。"
            + "请使用专业球探术语撰写报告，并严格输出 JSON。";

    @Value("${deepseek.api.key:}")
    private String apiKey;

    @Value("${deepseek.api.model:deepseek-chat}")
    private String model;

    @Value("${deepseek.api.mock:true}")
    private boolean mockMode;

    @Value("${deepseek.api.max-tokens:2000}")
    private int maxTokens;

    @Resource
    private RestTemplate restTemplate;

    @Resource
    private hoop.ballshow.ai.client.tools.ToolChatTransport toolChatTransport;

    @Override
    public hoop.ballshow.ai.client.tools.LlmChatMessage complete(
        List<hoop.ballshow.ai.client.tools.LlmChatMessage> messages,
        List<hoop.ballshow.ai.client.tools.LlmToolSpec> tools)
    {
        if (mockMode)
        {
            throw new hoop.ballshow.common.exception.ServiceException("当前为模拟模型，无法执行真实智能体任务");
        }
        return toolChatTransport.complete(API_URL, apiKey, model, maxTokens, messages, tools);
    }

    @Override
    public String chat(String prompt)
    {
        return doChat(REPORT_SYSTEM_PROMPT, prompt, true);
    }

    @Override
    public String chatWithSystemPrompt(String systemPrompt, String prompt)
    {
        return doChat(systemPrompt, prompt, false);
    }

    @Override
    public String getModelName()
    {
        return mockMode ? "mock-deepseek-chat" : model;
    }

    private String doChat(String systemPrompt, String prompt, boolean jsonResponse)
    {
        if (mockMode)
        {
            return buildMockResponse(jsonResponse);
        }
        if (apiKey == null || apiKey.isEmpty())
        {
            throw new RuntimeException("DeepSeek API Key 未配置，请设置 deepseek.api.key。");
        }

        try
        {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(apiKey);

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", model);
            body.put("max_tokens", maxTokens);
            body.put("messages", buildMessages(systemPrompt, prompt));
            if (jsonResponse)
            {
                Map<String, String> responseFormat = new HashMap<>();
                responseFormat.put("type", "json_object");
                body.put("response_format", responseFormat);
            }

            HttpEntity<String> request = new HttpEntity<>(JSON.toJSONString(body), headers);
            ResponseEntity<String> response = restTemplate.exchange(API_URL, HttpMethod.POST, request, String.class);
            if (response.getStatusCode() != HttpStatus.OK)
            {
                throw new RuntimeException("DeepSeek 服务返回异常: " + response.getStatusCode());
            }

            JSONObject respJson = JSON.parseObject(response.getBody());
            String content = respJson.getJSONArray("choices")
                .getJSONObject(0)
                .getJSONObject("message")
                .getString("content");
            return stripMarkdownCodeBlock(content);
        }
        catch (Exception e)
        {
            log.error("DeepSeek 调用失败: {}", e.getMessage(), e);
            throw new RuntimeException("DeepSeek 调用失败: " + e.getMessage(), e);
        }
    }

    private List<Map<String, String>> buildMessages(String systemPrompt, String prompt)
    {
        List<Map<String, String>> messages = new ArrayList<>();

        Map<String, String> systemMessage = new HashMap<>();
        systemMessage.put("role", "system");
        systemMessage.put("content", systemPrompt);
        messages.add(systemMessage);

        Map<String, String> userMessage = new HashMap<>();
        userMessage.put("role", "user");
        userMessage.put("content", prompt);
        messages.add(userMessage);
        return messages;
    }

    private String stripMarkdownCodeBlock(String text)
    {
        if (text == null)
        {
            return null;
        }
        String trimmed = text.trim();
        if (!trimmed.startsWith("```"))
        {
            return trimmed;
        }

        int firstNewline = trimmed.indexOf('\n');
        if (firstNewline > 0)
        {
            trimmed = trimmed.substring(firstNewline + 1);
        }
        if (trimmed.endsWith("```"))
        {
            trimmed = trimmed.substring(0, trimmed.length() - 3);
        }
        return trimmed.trim();
    }

    private String buildMockResponse(boolean jsonResponse)
    {
        if (!jsonResponse)
        {
            return "我是小龙虾。先给结论：我可以直接带你理解智瞳篮途的识别链路、演示流程和关键技术点。";
        }
        return "{\n"
            + "  \"content\": \"该球员具备较好的持球发起和转换推进能力，适合作为第二组织点培养。\",\n"
            + "  \"strengths\": [\"持球推进\", \"突破分球\", \"换防弹性\"],\n"
            + "  \"weaknesses\": [\"外线稳定性\", \"高强度对抗后的终结\"],\n"
            + "  \"overallRating\": 7.4\n"
            + "}";
    }
}
