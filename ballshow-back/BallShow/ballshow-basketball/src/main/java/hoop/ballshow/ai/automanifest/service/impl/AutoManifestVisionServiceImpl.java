package hoop.ballshow.ai.automanifest.service.impl;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.ai.automanifest.dto.AutoManifestVisionRequest;
import hoop.ballshow.ai.automanifest.dto.AutoManifestVisionResponse;
import hoop.ballshow.ai.automanifest.service.AutoManifestVisionService;
import hoop.ballshow.ai.automanifest.client.VisionModelClient;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import javax.annotation.Resource;
import java.util.ArrayList;
import java.util.List;

/**
 * Auto-Manifest W1 视觉感知服务实现。
 */
@Service
public class AutoManifestVisionServiceImpl implements AutoManifestVisionService
{
    @Resource
    private VisionModelClient visionModelClient;

    @Override
    public AutoManifestVisionResponse perceive(AutoManifestVisionRequest request)
    {
        List<String> errors = validate(request);
        if (!errors.isEmpty())
        {
            return AutoManifestVisionResponse.failed(errors);
        }

        try
        {
            String rawText = visionModelClient.analyzePage(request);
            AutoManifestVisionResponse response = parseResponse(rawText);
            response.setModel(visionModelClient.getModelName());
            response.setRawText(rawText);
            if (!StringUtils.hasText(response.getStatus()))
            {
                response.setStatus("ok");
            }
            return response;
        }
        catch (Exception e)
        {
            List<String> failErrors = new ArrayList<>();
            failErrors.add(e.getMessage());
            AutoManifestVisionResponse response = AutoManifestVisionResponse.failed(failErrors);
            response.setModel(visionModelClient.getModelName());
            return response;
        }
    }

    private List<String> validate(AutoManifestVisionRequest request)
    {
        List<String> errors = new ArrayList<>();
        if (request == null)
        {
            errors.add("request 不能为空");
            return errors;
        }
        if (!StringUtils.hasText(request.getUrl()))
        {
            errors.add("url 不能为空");
        }
        if (!StringUtils.hasText(request.getScreenshotBase64()))
        {
            errors.add("screenshotBase64 不能为空");
        }
        if (!StringUtils.hasText(request.getDomSnapshot()) && request.getDomElements().isEmpty())
        {
            errors.add("domSnapshot 与 domElements 不能同时为空");
        }
        return errors;
    }

    private AutoManifestVisionResponse parseResponse(String rawText)
    {
        String jsonText = extractJson(rawText);
        if (!StringUtils.hasText(jsonText))
        {
            List<String> errors = new ArrayList<>();
            errors.add("视觉模型未返回可解析 JSON");
            AutoManifestVisionResponse response = AutoManifestVisionResponse.failed(errors);
            response.setRawText(rawText);
            return response;
        }
        try
        {
            AutoManifestVisionResponse response = JSON.parseObject(jsonText, AutoManifestVisionResponse.class);
            return response == null ? AutoManifestVisionResponse.failed(singleError("视觉模型 JSON 为空")) : response;
        }
        catch (Exception e)
        {
            AutoManifestVisionResponse response = AutoManifestVisionResponse.failed(singleError("视觉模型 JSON 解析失败: " + e.getMessage()));
            response.setRawText(rawText);
            return response;
        }
    }

    private String extractJson(String rawText)
    {
        if (!StringUtils.hasText(rawText))
        {
            return null;
        }
        String trimmed = rawText.trim();
        int start = trimmed.indexOf('{');
        int end = trimmed.lastIndexOf('}');
        if (start < 0 || end < start)
        {
            return null;
        }
        return trimmed.substring(start, end + 1);
    }

    private List<String> singleError(String message)
    {
        List<String> errors = new ArrayList<>();
        errors.add(message);
        return errors;
    }
}
