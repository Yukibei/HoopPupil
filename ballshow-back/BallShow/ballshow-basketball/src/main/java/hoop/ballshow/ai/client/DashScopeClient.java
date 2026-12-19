package hoop.ballshow.ai.client;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.common.exception.ServiceException;
import org.springframework.web.client.HttpClientErrorException;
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
 * 通义千问 DashScope API 客户端。
 */
@Component
public class DashScopeClient implements LlmClient
{
    private static final Logger log = LoggerFactory.getLogger(DashScopeClient.class);

    private static final String API_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions";

    private static final String REPORT_SYSTEM_PROMPT =
        "你是一位资深 NBA / 职业篮球球探分析师，精通球员技术统计解读、战术适配性评估和潜力研判。"
            + "请使用专业球探术语撰写报告，并严格输出 JSON。";

    @Value("${dashscope.api.key:}")
    private String apiKey;

    @Value("${dashscope.api.model:qwen-plus}")
    private String model;

    @Value("${dashscope.api.mock:true}")
    private boolean mockMode;

    @Value("${dashscope.api.max-tokens:2000}")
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
            throw new ServiceException("当前为模拟模型，无法执行真实智能体任务");
        }
        try
        {
            return toolChatTransport.complete(API_URL, apiKey, model, maxTokens, messages, tools);
        }
        catch (HttpClientErrorException error)
        {
            throw modelFailure(error);
        }
    }

    private RuntimeException modelFailure(HttpClientErrorException error)
    {
        if (error.getResponseBodyAsString().contains("\"Arrearage\""))
        {
            return new ServiceException("阿里云百炼账号欠费，AI 服务暂不可用。请联系管理员核对账单。");
        }
        return error;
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
        return mockMode ? "mock-qwen-plus" : model;
    }

    private String doChat(String systemPrompt, String prompt, boolean jsonResponse)
    {
        if (mockMode)
        {
            return buildMockResponse(jsonResponse);
        }
        if (apiKey == null || apiKey.isEmpty())
        {
            throw new RuntimeException("DashScope API Key 未配置，请设置 dashscope.api.key 或 DASHSCOPE_API_KEY。");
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
                throw new RuntimeException("DashScope 服务返回异常: " + response.getStatusCode());
            }

            JSONObject respJson = JSON.parseObject(response.getBody());
            String content = respJson.getJSONArray("choices")
                .getJSONObject(0)
                .getJSONObject("message")
                .getString("content");
            return stripMarkdownCodeBlock(content);
        }
        catch (HttpClientErrorException error)
        {
            throw modelFailure(error);
        }
        catch (Exception e)
        {
            log.error("DashScope 调用失败: {}", e.getMessage(), e);
            throw new RuntimeException("DashScope 调用失败: " + e.getMessage(), e);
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
            return "我是小龙虾。直接说重点：我可以带你过智瞳篮途的战术复盘、球员追踪、结果解读和项目问答。";
        }
        return "{\n"
            + "  \"content\": \"该球员展现出稳定的终结能力和较强的持球处理能力，适合承担二持球点职责。\",\n"
            + "  \"strengths\": [\"突破终结\", \"挡拆阅读\", \"弱侧协防\"],\n"
            + "  \"weaknesses\": [\"对抗后出手稳定性\", \"转换防守回位\"],\n"
            + "  \"overallRating\": 7.6\n"
            + "}";
    }
}
