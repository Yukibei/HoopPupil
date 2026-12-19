package hoop.ballshow.ai.automanifest.client;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.ai.automanifest.dto.AutoManifestDomElement;
import hoop.ballshow.ai.automanifest.dto.AutoManifestVisionElement;
import hoop.ballshow.ai.automanifest.dto.AutoManifestVisionRequest;
import hoop.ballshow.ai.automanifest.dto.AutoManifestVisionResponse;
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
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestTemplate;

import javax.annotation.Resource;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Qwen-VL 视觉感知客户端，走 DashScope OpenAI 兼容接口。
 */
@Component
public class DashScopeVisionClient implements VisionModelClient
{
    private static final Logger log = LoggerFactory.getLogger(DashScopeVisionClient.class);

    private static final String SYSTEM_PROMPT =
        "你是前端智能体页面理解器。请根据页面截图和 DOM 摘要识别可交互元素，严格输出 JSON。"
            + "JSON 字段为 status、pageSummary、elements、errors。"
            + "elements 中每项包含 key、role、label、text、selector、source、confidence、x、y、width、height。"
            + "只关注按钮、输入框、上传区、下拉/切换控件、结果区和关键导航入口。";

    @Value("${auto-manifest.vision.api-url:https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions}")
    private String apiUrl;

    @Value("${auto-manifest.vision.api-key:${DASHSCOPE_API_KEY:${dashscope.api.key:}}}")
    private String apiKey;

    @Value("${auto-manifest.vision.model:qwen-vl-plus}")
    private String model;

    @Value("${auto-manifest.vision.mock:${dashscope.api.mock:true}}")
    private boolean mockMode;

    @Value("${auto-manifest.vision.max-tokens:1800}")
    private int maxTokens;

    @Resource
    private RestTemplate restTemplate;

    @Override
    public String analyzePage(AutoManifestVisionRequest request)
    {
        if (mockMode)
        {
            return buildMockResponse(request);
        }
        if (!StringUtils.hasText(apiKey))
        {
            throw new RuntimeException("DashScope Vision API Key 未配置，请设置 auto-manifest.vision.api-key 或 DASHSCOPE_API_KEY。");
        }

        try
        {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(apiKey);

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", resolveModel(request));
            body.put("max_tokens", maxTokens);
            body.put("messages", buildMessages(request));
            Map<String, String> responseFormat = new HashMap<>();
            responseFormat.put("type", "json_object");
            body.put("response_format", responseFormat);

            HttpEntity<String> entity = new HttpEntity<>(JSON.toJSONString(body), headers);
            ResponseEntity<String> response = restTemplate.exchange(apiUrl, HttpMethod.POST, entity, String.class);
            if (response.getStatusCode() != HttpStatus.OK)
            {
                throw new RuntimeException("DashScope Vision 服务返回异常: " + response.getStatusCode());
            }

            JSONObject responseJson = JSON.parseObject(response.getBody());
            String content = responseJson.getJSONArray("choices")
                .getJSONObject(0)
                .getJSONObject("message")
                .getString("content");
            return stripMarkdownCodeBlock(content);
        }
        catch (Exception e)
        {
            log.error("DashScope Vision 调用失败: {}", e.getMessage(), e);
            throw new RuntimeException("DashScope Vision 调用失败: " + e.getMessage(), e);
        }
    }

    @Override
    public String getModelName()
    {
        return mockMode ? "mock-qwen-vl" : model;
    }

    private List<Map<String, Object>> buildMessages(AutoManifestVisionRequest request)
    {
        List<Map<String, Object>> messages = new ArrayList<>();

        Map<String, Object> systemMessage = new LinkedHashMap<>();
        systemMessage.put("role", "system");
        systemMessage.put("content", SYSTEM_PROMPT);
        messages.add(systemMessage);

        Map<String, Object> userMessage = new LinkedHashMap<>();
        userMessage.put("role", "user");
        List<Map<String, Object>> content = new ArrayList<>();
        content.add(textBlock(buildPrompt(request)));
        content.add(imageBlock(request.getScreenshotBase64()));
        userMessage.put("content", content);
        messages.add(userMessage);
        return messages;
    }

    private Map<String, Object> textBlock(String text)
    {
        Map<String, Object> block = new LinkedHashMap<>();
        block.put("type", "text");
        block.put("text", text);
        return block;
    }

    private Map<String, Object> imageBlock(String screenshotBase64)
    {
        Map<String, Object> imageUrl = new LinkedHashMap<>();
        imageUrl.put("url", "data:image/png;base64," + screenshotBase64);

        Map<String, Object> block = new LinkedHashMap<>();
        block.put("type", "image_url");
        block.put("image_url", imageUrl);
        return block;
    }

    private String buildPrompt(AutoManifestVisionRequest request)
    {
        StringBuilder builder = new StringBuilder();
        builder.append("页面 URL: ").append(nullToEmpty(request.getUrl())).append('\n');
        builder.append("页面路由: ").append(nullToEmpty(request.getRoute())).append('\n');
        builder.append("页面标题: ").append(nullToEmpty(request.getTitle())).append('\n');
        if (StringUtils.hasText(request.getPromptHint()))
        {
            builder.append("额外提示: ").append(request.getPromptHint()).append('\n');
        }
        builder.append("\nDOM 候选元素摘要（优先使用 selector / aria / data-testid）：\n");
        int count = 0;
        for (AutoManifestDomElement element : request.getDomElements())
        {
            if (element == null || count >= 80)
            {
                continue;
            }
            count++;
            appendDomElement(builder, element);
        }
        builder.append("\nDOM 快照摘要:\n").append(truncate(request.getDomSnapshot(), 10000));
        builder.append("\n请结合截图的视觉位置修正 DOM 误判，输出严格 JSON，不要输出 Markdown。");
        return builder.toString();
    }

    private void appendDomElement(StringBuilder builder, AutoManifestDomElement element)
    {
        builder.append("- ")
            .append(nullToEmpty(element.getKey()))
            .append(" tag=").append(nullToEmpty(element.getTagName()))
            .append(" role=").append(nullToEmpty(element.getRole()))
            .append(" label=").append(nullToEmpty(element.getLabel()))
            .append(" text=").append(nullToEmpty(element.getText()))
            .append(" selector=").append(nullToEmpty(element.getSelector()))
            .append('\n');
    }

    private String resolveModel(AutoManifestVisionRequest request)
    {
        return StringUtils.hasText(request.getModel()) ? request.getModel() : model;
    }

    private String buildMockResponse(AutoManifestVisionRequest request)
    {
        AutoManifestVisionResponse response = new AutoManifestVisionResponse();
        response.setStatus("ok");
        response.setModel("mock-qwen-vl");
        response.setPageSummary("基于 DOM 候选元素生成的本地 mock 视觉识别结果。");

        List<AutoManifestVisionElement> elements = new ArrayList<>();
        int index = 0;
        for (AutoManifestDomElement domElement : request.getDomElements())
        {
            if (domElement == null || !isCandidate(domElement) || index >= 20)
            {
                continue;
            }
            index++;
            elements.add(toVisionElement(domElement, index));
        }
        response.setElements(elements);
        return JSON.toJSONString(response);
    }

    private boolean isCandidate(AutoManifestDomElement element)
    {
        String role = nullToEmpty(element.getRole()).toLowerCase();
        String tagName = nullToEmpty(element.getTagName()).toLowerCase();
        String label = (nullToEmpty(element.getLabel()) + " " + nullToEmpty(element.getText())).toLowerCase();
        return "button".equals(role) || "textbox".equals(role) || "combobox".equals(role)
            || "input".equals(tagName) || "button".equals(tagName) || "select".equals(tagName)
            || label.contains("上传") || label.contains("结果") || label.contains("分析");
    }

    private AutoManifestVisionElement toVisionElement(AutoManifestDomElement domElement, int index)
    {
        AutoManifestVisionElement element = new AutoManifestVisionElement();
        element.setKey(StringUtils.hasText(domElement.getKey()) ? domElement.getKey() : "element-" + index);
        element.setRole(StringUtils.hasText(domElement.getRole()) ? domElement.getRole() : domElement.getTagName());
        element.setLabel(resolveLabel(domElement));
        element.setText(domElement.getText());
        element.setSelector(domElement.getSelector());
        element.setSource("mock-dom");
        element.setConfidence(0.72D);
        element.setX(domElement.getX());
        element.setY(domElement.getY());
        element.setWidth(domElement.getWidth());
        element.setHeight(domElement.getHeight());
        return element;
    }

    private String resolveLabel(AutoManifestDomElement element)
    {
        if (StringUtils.hasText(element.getLabel()))
        {
            return element.getLabel();
        }
        if (StringUtils.hasText(element.getAriaLabel()))
        {
            return element.getAriaLabel();
        }
        return element.getText();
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

    private String truncate(String text, int maxLength)
    {
        if (text == null || text.length() <= maxLength)
        {
            return nullToEmpty(text);
        }
        return text.substring(0, maxLength) + "\n...[truncated]";
    }

    private String nullToEmpty(String text)
    {
        return text == null ? "" : text;
    }
}
