package hoop.ballshow.ai.client;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.common.config.RuoYiConfig;
import hoop.ballshow.common.constant.Constants;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.file.FileUploadUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import javax.annotation.Resource;
import java.io.File;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * AI头像生成客户端（DashScope 万相图像编辑）
 */
@Component
public class AiAvatarClient
{
    private static final Logger log = LoggerFactory.getLogger(AiAvatarClient.class);

    @Value("${ai.avatar.mock:true}")
    private boolean mockMode;

    @Value("${ai.avatar.provider:dashscope}")
    private String provider;

    @Value("${ai.avatar.api-url:https://dashscope.aliyuncs.com/api/v1/services/aigc/image2image/image-synthesis}")
    private String apiUrl;

    @Value("${ai.avatar.task-url-template:https://dashscope.aliyuncs.com/api/v1/tasks/{task_id}}")
    private String taskUrlTemplate;

    @Value("${ai.avatar.api-key:${DASHSCOPE_API_KEY:${dashscope.api.key:}}}")
    private String apiKey;

    @Value("${ai.avatar.model:wanx2.1-imageedit}")
    private String model;

    @Value("${ai.avatar.timeout:90000}")
    private int timeout;

    @Value("${ai.avatar.poll-interval:3000}")
    private long pollIntervalMs;

    @Resource
    private RestTemplate restTemplate;

    /** 提交头像风格生成任务 */
    public AvatarTaskResult submitTask(String sourceImgPath, String style)
    {
        AvatarStyleConfig config = AvatarStyleConfig.get(style);
        log.info("提交 AI 头像任务: style={}, strength={}", style, config.getStrength());
        return submitEditTask(sourceImgPath, config, "头像");
    }

    /** 基于已有头像，生成球衣版本 */
    public AvatarTaskResult submitJerseyTask(String sourceImgPath, String team, Integer number, String name)
    {
        AvatarStyleConfig config = AvatarStyleConfig.buildJerseyConfig(team, number, name);
        log.info("提交 AI 球衣任务: team={}, number={}, strength={}", team, number, config.getStrength());
        return submitEditTask(sourceImgPath, config, "球衣");
    }

    public String getProviderName()
    {
        return mockMode ? "mock-" + provider : provider;
    }

    /**
     * 通用的图像编辑任务提交（头像/球衣共用）
     */
    private AvatarTaskResult submitEditTask(String sourceImgPath, AvatarStyleConfig config, String taskLabel)
    {
        if (mockMode) { return buildMockResult(sourceImgPath, taskLabel); }
        validateConfig();
        try
        {
            String baseImageData = encodeSourceImage(sourceImgPath);
            Map<String, Object> body = buildRequestBody(config, baseImageData);
            HttpHeaders headers = createJsonHeaders();
            headers.set("X-DashScope-Async", "enable");

            ResponseEntity<String> response = restTemplate.exchange(
                    URI.create(apiUrl), HttpMethod.POST,
                    new HttpEntity<>(JSON.toJSONString(body), headers), String.class);

            String externalTaskId = extractTaskId(response, taskLabel);
            AvatarTaskResult result = pollDashScopeTask(externalTaskId);
            result.setExternalTaskId(externalTaskId);
            return result;
        }
        catch (Exception e)
        {
            log.error("AI{}任务执行失败: {}", taskLabel, e.getMessage(), e);
            AvatarTaskResult result = new AvatarTaskResult();
            result.setStatus("failed");
            result.setErrorMsg(e.getMessage());
            return result;
        }
    }

    private Map<String, Object> buildRequestBody(AvatarStyleConfig config, String baseImageData)
    {
        Map<String, Object> input = new LinkedHashMap<>();
        input.put("function", "description_edit");
        input.put("prompt", config.getPrompt());
        input.put("base_image_url", baseImageData);

        Map<String, Object> parameters = new LinkedHashMap<>();
        parameters.put("n", 1);
        parameters.put("watermark", false);
        parameters.put("strength", config.getStrength());

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", model);
        body.put("input", input);
        body.put("parameters", parameters);
        return body;
    }

    private String extractTaskId(ResponseEntity<String> response, String label)
    {
        JSONObject root = parseResponse(response, "创建" + label + "任务");
        JSONObject output = root.getJSONObject("output");
        if (output == null) { throw new IllegalStateException("创建" + label + "任务缺少 output 字段"); }
        String taskId = output.getString("task_id");
        if (taskId == null || taskId.trim().isEmpty())
        {
            throw new IllegalStateException("创建" + label + "任务缺少 task_id");
        }
        return taskId;
    }

    private AvatarTaskResult pollDashScopeTask(String taskId) throws Exception
    {
        long deadline = System.currentTimeMillis() + timeout;
        AvatarTaskResult latest = new AvatarTaskResult();
        latest.setExternalTaskId(taskId);
        latest.setStatus("processing");
        while (System.currentTimeMillis() < deadline)
        {
            latest = queryDashScopeTask(taskId);
            if ("done".equals(latest.getStatus()) || "failed".equals(latest.getStatus())) { return latest; }
            Thread.sleep(Math.max(1500L, pollIntervalMs));
        }
        latest.setStatus("failed");
        latest.setErrorMsg("生成超时，请稍后重试");
        return latest;
    }

    private AvatarTaskResult queryDashScopeTask(String taskId) throws Exception
    {
        String queryUrl = taskUrlTemplate.replace("{task_id}", taskId);
        ResponseEntity<String> response = restTemplate.exchange(
                URI.create(queryUrl), HttpMethod.GET,
                new HttpEntity<>(createJsonHeaders()), String.class);

        JSONObject root = parseResponse(response, "查询任务");
        JSONObject output = root.getJSONObject("output");
        if (output == null) { throw new IllegalStateException("查询任务缺少 output 字段"); }

        String taskStatus = output.getString("task_status");
        AvatarTaskResult result = new AvatarTaskResult();
        result.setExternalTaskId(taskId);

        if ("PENDING".equalsIgnoreCase(taskStatus) || "RUNNING".equalsIgnoreCase(taskStatus))
        {
            result.setStatus("processing");
            return result;
        }
        if ("SUCCEEDED".equalsIgnoreCase(taskStatus)) { return handleSucceeded(output, result); }

        result.setStatus("failed");
        result.setErrorMsg(output.getString("message") != null
                ? output.getString("message") : "生成失败");
        return result;
    }

    private AvatarTaskResult handleSucceeded(JSONObject output, AvatarTaskResult result) throws Exception
    {
        JSONArray results = output.getJSONArray("results");
        String remoteUrl = null;
        String partialError = null;
        if (results != null)
        {
            for (int i = 0; i < results.size(); i++)
            {
                JSONObject item = results.getJSONObject(i);
                if (item == null) { continue; }
                if (remoteUrl == null && item.getString("url") != null) { remoteUrl = item.getString("url"); }
                if (partialError == null && item.getString("message") != null) { partialError = item.getString("message"); }
            }
        }
        if (remoteUrl == null || remoteUrl.trim().isEmpty())
        {
            result.setStatus("failed");
            result.setErrorMsg(partialError != null ? partialError : "任务成功但未返回图片地址");
            return result;
        }
        result.setStatus("done");
        result.setResultImgUrl(downloadResultImage(remoteUrl));
        populateCostMetrics(output, result);
        return result;
    }

    private void populateCostMetrics(JSONObject output, AvatarTaskResult result)
    {
        String submitTime = output.getString("submit_time");
        String endTime = output.getString("end_time");
        if (submitTime == null || endTime == null) { return; }
        try
        {
            java.time.format.DateTimeFormatter fmt =
                    java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss.SSS");
            java.time.LocalDateTime start = java.time.LocalDateTime.parse(submitTime, fmt);
            java.time.LocalDateTime end = java.time.LocalDateTime.parse(endTime, fmt);
            result.setCostMs((int) Math.max(java.time.Duration.between(start, end).toMillis(), 0));
        }
        catch (Exception ignored) { }
    }

    private JSONObject parseResponse(ResponseEntity<String> response, String actionName)
    {
        if (!response.getStatusCode().is2xxSuccessful())
        {
            throw new IllegalStateException(actionName + "失败，HTTP状态=" + response.getStatusCode());
        }
        JSONObject root = JSON.parseObject(response.getBody());
        if (root == null) { throw new IllegalStateException(actionName + "返回空响应"); }
        if (root.getString("code") != null && root.getString("message") != null
                && root.getJSONObject("output") == null)
        {
            throw new IllegalStateException(actionName + "失败: " + root.getString("message"));
        }
        return root;
    }

    private HttpHeaders createJsonHeaders()
    {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(apiKey);
        return headers;
    }

    private String encodeSourceImage(String sourceImgPath) throws Exception
    {
        Path imagePath = resolveLocalPath(sourceImgPath);
        byte[] bytes = Files.readAllBytes(imagePath);
        String mimeType = Files.probeContentType(imagePath);
        if (mimeType == null || mimeType.trim().isEmpty()) { mimeType = guessMimeType(imagePath.getFileName().toString()); }
        return "data:" + mimeType + ";base64," + Base64.getEncoder().encodeToString(bytes);
    }

    private Path resolveLocalPath(String sourceImgPath)
    {
        if (sourceImgPath == null || sourceImgPath.trim().isEmpty()) { throw new IllegalArgumentException("原图路径为空"); }
        // /profile/avatar/... 虚拟路径前缀
        if (sourceImgPath.startsWith(Constants.RESOURCE_PREFIX))
        {
            return Paths.get(RuoYiConfig.getProfile() + sourceImgPath.substring(Constants.RESOURCE_PREFIX.length()));
        }
        // 已经是 profile 根目录开头的绝对路径
        if (sourceImgPath.startsWith(RuoYiConfig.getProfile())) { return Paths.get(sourceImgPath); }
        // Windows/Unix 绝对路径（球衣任务 resultImg 存的是绝对路径）
        Path p = Paths.get(sourceImgPath);
        if (p.isAbsolute()) { return p; }
        throw new IllegalArgumentException("无法解析原图路径: " + sourceImgPath);
    }

    private String downloadResultImage(String remoteImageUrl) throws Exception
    {
        byte[] imageBytes = restTemplate.getForObject(URI.create(remoteImageUrl), byte[].class);
        if (imageBytes == null || imageBytes.length == 0) { throw new IllegalStateException("下载生成结果失败"); }
        String ext = extractExtension(remoteImageUrl);
        String fileName = DateUtils.datePath() + "/" + UUID.randomUUID().toString().replace("-", "") + "." + ext;
        File file = FileUploadUtils.getAbsoluteFile(RuoYiConfig.getAvatarPath(), fileName);
        Files.write(file.toPath(), imageBytes);
        return FileUploadUtils.getPathFileName(RuoYiConfig.getAvatarPath(), fileName);
    }

    private String extractExtension(String url)
    {
        String clean = url.contains("?") ? url.substring(0, url.indexOf('?')) : url;
        int dot = clean.lastIndexOf('.');
        if (dot == -1) { return "png"; }
        String ext = clean.substring(dot + 1).toLowerCase(Locale.ROOT);
        switch (ext) { case "jpg": case "jpeg": case "png": case "webp": case "bmp": return ext; default: return "png"; }
    }

    private String guessMimeType(String fileName)
    {
        String n = fileName.toLowerCase(Locale.ROOT);
        if (n.endsWith(".png")) { return "image/png"; }
        if (n.endsWith(".webp")) { return "image/webp"; }
        if (n.endsWith(".bmp")) { return "image/bmp"; }
        return "image/jpeg";
    }

    private void validateConfig()
    {
        if (apiKey == null || apiKey.trim().isEmpty())
        {
            throw new IllegalStateException("AI头像 API Key 未配置，请设置 ai.avatar.api-key 或 DASHSCOPE_API_KEY");
        }
    }

    private AvatarTaskResult buildMockResult(String sourceImgPath, String label)
    {
        log.info("[Mock模式] 模拟 AI {} 生成", label);
        try { Thread.sleep(1200L); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        AvatarTaskResult result = new AvatarTaskResult();
        result.setExternalTaskId("mock-" + System.currentTimeMillis());
        result.setStatus("done");
        result.setResultImgUrl(sourceImgPath);
        result.setCostMs(1200);
        return result;
    }
}
