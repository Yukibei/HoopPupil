package hoop.ballshow.ai.client;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import javax.annotation.Resource;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;

/**
 * AI视频生成客户端（支持即梦AI / 可灵，含Mock模式）
 * <p>
 * 即梦AI通过火山引擎 OpenAPI 调用，使用 HMAC-SHA256 签名认证。
 * 可灵通过 JWT HS256 认证。
 * </p>
 *
 * @author ballshow
 * @date 2026-03-04
 */
@Component
public class AiVideoClient
{
    private static final Logger log = LoggerFactory.getLogger(AiVideoClient.class);

    /* ========== 通用配置 ========== */

    @Value("${ai-video.provider:jimeng}")
    private String provider;

    @Value("${ai-video.mock:true}")
    private boolean mockMode;

    @Value("${ai-video.timeout:120000}")
    private int timeout;

    @Value("${ai-video.poll-interval:5000}")
    private long pollIntervalMs;

    /* ========== 即梦配置（火山引擎 OpenAPI） ========== */

    @Value("${ai-video.jimeng.access-key-id:}")
    private String jimengAccessKeyId;

    @Value("${ai-video.jimeng.secret-access-key:}")
    private String jimengSecretAccessKey;

    @Value("${ai-video.jimeng.host:visual.volcengineapi.com}")
    private String jimengHost;

    @Value("${ai-video.jimeng.region:cn-north-1}")
    private String jimengRegion;

    @Value("${ai-video.jimeng.req-key-t2v:jimeng_ti2v_v30_pro}")
    private String jimengReqKeyT2v;

    @Value("${ai-video.jimeng.req-key-i2v:jimeng_ti2v_v30_pro}")
    private String jimengReqKeyI2v;

    /* ========== 可灵配置 ========== */

    @Value("${ai-video.kling.base-url}")
    private String klingBaseUrl;

    @Value("${ai-video.kling.api-key:}")
    private String klingApiKey;

    @Value("${ai-video.kling.access-key:${ai-video.kling.api-key:}}")
    private String klingAccessKey;

    @Value("${ai-video.kling.secret-key:}")
    private String klingSecretKey;

    @Value("${ai-video.kling.model}")
    private String klingModel;

    @Value("${ai-video.kling.jwt-expire-seconds:1800}")
    private long klingJwtExpireSeconds;

    @Resource
    private RestTemplate restTemplate;

    /* ========== 公开方法 ========== */

    public VideoTaskResult submitTask(String prompt, List<String> imageUrls, String style, int duration)
    {
        return submitTask(prompt, imageUrls, style, duration, null, null);
    }

    public VideoTaskResult submitTask(String prompt, List<String> imageUrls,
                                       String style, int duration, String aiProvider, String aspectRatio)
    {
        if (mockMode)
        {
            return buildMockSubmitResult();
        }
        String effectiveProvider = resolveProvider(aiProvider);
        try
        {
            if ("kling".equalsIgnoreCase(effectiveProvider))
            {
                return submitKlingTask(prompt, imageUrls, aspectRatio, duration);
            }
            return submitJimengTask(prompt, imageUrls, style, duration);
        }
        catch (Exception e)
        {
            log.error("AI视频任务提交失败：{}", e.getMessage(), e);
            VideoTaskResult result = new VideoTaskResult();
            result.setStatus("failed");
            result.setErrorMsg(e.getMessage());
            return result;
        }
    }

    public VideoTaskResult pollTask(String externalTaskId)
    {
        return pollTask(externalTaskId, null, false);
    }

    public VideoTaskResult pollTask(String externalTaskId, String aiProvider, boolean hasImage)
    {
        if (mockMode)
        {
            return buildMockPollResult();
        }
        String effectiveProvider = resolveProvider(aiProvider);
        if ("kling".equalsIgnoreCase(effectiveProvider))
        {
            return pollKlingTask(externalTaskId, hasImage);
        }
        return pollJimengTask(externalTaskId);
    }

    public String getProviderName()
    {
        return mockMode ? "mock-" + provider : provider;
    }

    @Value("${ballshow.profile:}")
    private String uploadPath;

    /* ========== 即梦AI（火山引擎 HMAC-SHA256 签名） ========== */

    private VideoTaskResult submitJimengTask(String prompt, List<String> imageUrls,
                                              String style, int duration)
    {
        validateJimengCredentials();

        boolean hasImages = imageUrls != null && !imageUrls.isEmpty();
        String reqKey = hasImages ? jimengReqKeyI2v : jimengReqKeyT2v;

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("req_key", reqKey);
        body.put("prompt", prompt);
        body.put("seed", -1);
        body.put("aspect_ratio", "16:9");
        if (hasImages)
        {
            // 本地路径需要转base64（即梦无法访问localhost）
            List<String> base64List = convertToBase64(imageUrls);
            if (base64List != null && !base64List.isEmpty())
            {
                body.put("binary_data_base64", base64List);
            }
            else
            {
                body.put("image_urls", imageUrls);
            }
        }

        String jsonBody = JSON.toJSONString(body);
        log.info("[即梦] 提交任务: req_key={}, prompt长度={}, hasImages={}", reqKey, prompt.length(), hasImages);

        String queryString = "Action=CVSync2AsyncSubmitTask&Version=2022-08-31";
        return executeJimengRequest(queryString, jsonBody, true);
    }

    /**
     * 将本地路径的图片转为base64列表，公网URL直接返回null（走image_urls）
     */
    private List<String> convertToBase64(List<String> imageUrls)
    {
        if (imageUrls == null || imageUrls.isEmpty()) return null;

        List<String> result = new ArrayList<>();
        for (String url : imageUrls)
        {
            if (url == null || url.trim().isEmpty()) continue;
            // 仅处理本地路径（/profile/xxx）
            if (url.startsWith("/profile") && uploadPath != null && !uploadPath.isEmpty())
            {
                String filePath = uploadPath + url.substring("/profile".length());
                try
                {
                    java.io.File file = new java.io.File(filePath);
                    if (file.isFile() && file.getCanonicalFile().toPath().startsWith(
                            new java.io.File(uploadPath).getCanonicalFile().toPath()))
                    {
                        byte[] bytes = java.nio.file.Files.readAllBytes(file.toPath());
                        result.add(Base64.getEncoder().encodeToString(bytes));
                        log.info("[视频生成] 本地图片转base64: {} ({}KB)", filePath, bytes.length / 1024);
                    }
                    else
                    {
                        log.warn("[视频生成] 本地图片不存在: {}", filePath);
                        return null;
                    }
                }
                catch (Exception e)
                {
                    log.warn("[即梦] 读取本地图片失败: {}", e.getMessage());
                    return null;
                }
            }
            else
            {
                // 非本地路径，交给 image_urls 处理
                return null;
            }
        }
        return result.isEmpty() ? null : result;
    }

    private VideoTaskResult pollJimengTask(String externalTaskId)
    {
        long begin = System.currentTimeMillis();
        long deadline = begin + timeout;
        VideoTaskResult latest = new VideoTaskResult();
        latest.setExternalTaskId(externalTaskId);
        latest.setStatus("processing");

        while (System.currentTimeMillis() < deadline)
        {
            latest = queryJimengTaskOnce(externalTaskId);
            if ("done".equals(latest.getStatus()) || "failed".equals(latest.getStatus()))
            {
                return latest;
            }
            try
            {
                Thread.sleep(Math.max(3000L, pollIntervalMs));
            }
            catch (InterruptedException e)
            {
                Thread.currentThread().interrupt();
                latest.setStatus("failed");
                latest.setErrorMsg("轮询即梦任务被中断");
                return latest;
            }
        }
        latest.setStatus("failed");
        latest.setErrorMsg("即梦任务轮询超时");
        return latest;
    }

    private VideoTaskResult queryJimengTaskOnce(String externalTaskId)
    {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("req_key", jimengReqKeyT2v);
        body.put("task_id", externalTaskId);

        String jsonBody = JSON.toJSONString(body);
        String queryString = "Action=CVSync2AsyncGetResult&Version=2022-08-31";
        return executeJimengRequest(queryString, jsonBody, false);
    }

    /**
     * 统一执行即梦API请求（使用URI避免RestTemplate模板解析问题）
     */
    private VideoTaskResult executeJimengRequest(String queryString, String jsonBody, boolean isSubmit)
    {
        HttpHeaders headers = buildJimengHeaders(queryString, jsonBody);

        java.net.URI uri = java.net.URI.create("https://" + jimengHost + "/?" + queryString);
        try
        {
            ResponseEntity<String> response = restTemplate.exchange(
                    uri, HttpMethod.POST, new HttpEntity<>(jsonBody, headers), String.class);

            log.info("[即梦] 响应状态: {}, body长度: {}", response.getStatusCode(),
                    response.getBody() != null ? response.getBody().length() : 0);

            if (!response.getStatusCode().is2xxSuccessful())
            {
                throw new RuntimeException("即梦API返回非200: HTTP " + response.getStatusCode()
                        + ", body=" + truncate(response.getBody(), 500));
            }

            String responseBody = response.getBody();
            // 检查业务层错误
            JSONObject root = JSON.parseObject(responseBody);
            if (root != null && root.getInteger("code") != null && root.getInteger("code") != 10000)
            {
                throw new RuntimeException("即梦业务错误: code=" + root.getInteger("code")
                        + ", message=" + root.getString("message"));
            }

            return isSubmit ? parseJimengSubmitResponse(responseBody)
                    : parseJimengPollResponse(responseBody, null);
        }
        catch (org.springframework.web.client.HttpClientErrorException e)
        {
            log.error("[即梦] HTTP客户端错误: status={}, body={}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new RuntimeException("即梦API错误: " + e.getStatusCode() + " - " + truncate(e.getResponseBodyAsString(), 300));
        }
        catch (org.springframework.web.client.HttpServerErrorException e)
        {
            log.error("[即梦] HTTP服务器错误: status={}, body={}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new RuntimeException("即梦服务器错误: " + e.getStatusCode());
        }
        catch (org.springframework.web.client.ResourceAccessException e)
        {
            log.error("[即梦] 网络连接失败: {}", e.getMessage());
            throw new RuntimeException("即梦API网络连接失败: " + e.getMessage());
        }
    }

    private void validateJimengCredentials()
    {
        if (jimengAccessKeyId == null || jimengAccessKeyId.trim().isEmpty())
        {
            throw new RuntimeException("即梦AI未配置access-key-id，请在application-local.yml中配置ai-video.jimeng.access-key-id");
        }
        if (jimengSecretAccessKey == null || jimengSecretAccessKey.trim().isEmpty())
        {
            throw new RuntimeException("即梦AI未配置secret-access-key，请在application-local.yml中配置ai-video.jimeng.secret-access-key");
        }
    }

    private HttpHeaders buildJimengHeaders(String queryString, String jsonBody)
    {
        VolcengineSigner signer = new VolcengineSigner(
                jimengAccessKeyId, jimengSecretAccessKey, jimengRegion, "cv", jimengHost);
        Map<String, String> signedHeaders = signer.sign(queryString, jsonBody);

        HttpHeaders headers = new HttpHeaders();
        signedHeaders.forEach(headers::set);
        return headers;
    }

    private VideoTaskResult parseJimengSubmitResponse(String responseBody)
    {
        JSONObject root = JSON.parseObject(responseBody);
        JSONObject data = root.getJSONObject("data");

        String taskId = null;
        if (data != null)
        {
            taskId = data.getString("task_id");
        }
        if (taskId == null)
        {
            taskId = root.getString("task_id");
        }
        if (taskId == null)
        {
            throw new RuntimeException("即梦提交成功但未返回task_id，响应: " + responseBody);
        }

        VideoTaskResult result = new VideoTaskResult();
        result.setExternalTaskId(taskId);
        result.setStatus("processing");
        return result;
    }

    private VideoTaskResult parseJimengPollResponse(String responseBody, String externalTaskId)
    {
        JSONObject root = JSON.parseObject(responseBody);
        JSONObject data = root.getJSONObject("data");
        if (data == null)
        {
            data = root;
        }

        String rawStatus = data.getString("status");
        String status = normalizeStatus(rawStatus);

        VideoTaskResult result = new VideoTaskResult();
        result.setExternalTaskId(externalTaskId);
        result.setStatus(status);

        // 提取视频URL（可能在 video_url 或 resp_data 数组中）
        String videoUrl = data.getString("video_url");
        if (videoUrl == null)
        {
            JSONArray respData = data.getJSONArray("resp_data");
            if (respData != null && !respData.isEmpty())
            {
                JSONObject first = respData.getJSONObject(0);
                if (first != null)
                {
                    videoUrl = first.getString("video_url");
                }
            }
        }
        result.setVideoUrl(videoUrl);
        result.setThumbnailUrl(data.getString("thumbnail_url"));
        result.setErrorMsg(data.getString("error"));
        return result;
    }

    /* ========== 可灵AI（JWT HS256 认证） ========== */

    private VideoTaskResult submitKlingTask(String prompt, List<String> imageUrls,
                                             String aspectRatio, int duration)
    {
        String token = createKlingJwt();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(token);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("prompt", prompt);
        if (duration != 5 && duration != 10)
            throw new IllegalArgumentException("可灵视频时长请选择 5 秒或 10 秒");
        body.put("model_name", klingModel);
        body.put("mode", "std");
        body.put("duration", String.valueOf(duration));
        boolean hasImage = imageUrls != null && !imageUrls.isEmpty();
        if (hasImage)
        {
            if (imageUrls.size() != 1) throw new IllegalArgumentException("可灵图生视频需要一张首帧图片");
            List<String> encoded = convertToBase64(imageUrls);
            String image = imageUrls.get(0);
            if (encoded != null) image = encoded.get(0);
            else if (image == null || !image.matches("https?://.+"))
                throw new IllegalArgumentException("未找到可灵首帧图片，请重新上传");
            body.put("image", image);
        }
        else
        {
            body.put("aspect_ratio", pickFirstNonBlank(aspectRatio, "16:9"));
        }

        ResponseEntity<String> response = restTemplate.exchange(
                klingEndpoint(hasImage), HttpMethod.POST, new HttpEntity<>(JSON.toJSONString(body), headers), String.class);

        if (!response.getStatusCode().is2xxSuccessful())
        {
            throw new RuntimeException("可灵任务提交失败: " + response.getStatusCode());
        }
        return parseKlingSubmitResponse(response.getBody());
    }

    private VideoTaskResult pollKlingTask(String externalTaskId, boolean hasImage)
    {
        long begin = System.currentTimeMillis();
        long deadline = begin + timeout;
        VideoTaskResult latest = new VideoTaskResult();
        latest.setExternalTaskId(externalTaskId);
        latest.setStatus("processing");

        while (System.currentTimeMillis() < deadline)
        {
            latest = queryKlingTaskOnce(externalTaskId, hasImage);
            if ("done".equals(latest.getStatus()) || "failed".equals(latest.getStatus()))
            {
                return latest;
            }
            try
            {
                Thread.sleep(Math.max(500L, pollIntervalMs));
            }
            catch (InterruptedException e)
            {
                Thread.currentThread().interrupt();
                latest.setStatus("failed");
                latest.setErrorMsg("轮询可灵任务被中断");
                return latest;
            }
        }
        latest.setStatus("failed");
        latest.setErrorMsg("可灵任务轮询超时");
        return latest;
    }

    private VideoTaskResult queryKlingTaskOnce(String externalTaskId, boolean hasImage)
    {
        String token = createKlingJwt();
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        headers.setContentType(MediaType.APPLICATION_JSON);

        String statusUrl = klingEndpoint(hasImage) + "/" + externalTaskId;
        ResponseEntity<String> response = restTemplate.exchange(
                statusUrl, HttpMethod.GET, new HttpEntity<>(headers), String.class);
        if (!response.getStatusCode().is2xxSuccessful())
        {
            throw new RuntimeException("查询可灵任务失败: " + response.getStatusCode());
        }
        return parseKlingPollResponse(response.getBody(), externalTaskId);
    }

    private String klingEndpoint(boolean hasImage)
    {
        return klingBaseUrl + (hasImage ? "/image2video" : "/text2video");
    }

    private JSONObject klingData(String responseBody)
    {
        JSONObject root = JSON.parseObject(responseBody);
        if (root == null) throw new IllegalStateException("可灵返回空响应");
        Integer code = root.getInteger("code");
        if (code == null || code != 0)
            throw new IllegalStateException("可灵请求失败（" + code + "）" + root.getString("message"));
        JSONObject data = root.getJSONObject("data");
        if (data == null) throw new IllegalStateException("可灵响应缺少任务数据");
        return data;
    }

    private VideoTaskResult parseKlingSubmitResponse(String responseBody)
    {
        String taskId = pickFirstNonBlank(klingData(responseBody).getString("task_id"));
        if (taskId == null) throw new IllegalStateException("可灵未返回任务编号");
        VideoTaskResult result = new VideoTaskResult();
        result.setExternalTaskId(taskId);
        result.setStatus("processing");
        return result;
    }

    private VideoTaskResult parseKlingPollResponse(String responseBody, String externalTaskId)
    {
        JSONObject data = klingData(responseBody);
        VideoTaskResult result = new VideoTaskResult();
        result.setExternalTaskId(externalTaskId);
        result.setStatus(normalizeStatus(data.getString("task_status")));
        if ("failed".equals(result.getStatus()))
            result.setErrorMsg(pickFirstNonBlank(data.getString("task_status_msg"), "可灵生成失败"));
        if (!"done".equals(result.getStatus())) return result;

        JSONObject output = data.getJSONObject("task_result");
        JSONArray videos = output == null ? null : output.getJSONArray("videos");
        JSONObject video = videos == null || videos.isEmpty() ? null : videos.getJSONObject(0);
        if (video == null || pickFirstNonBlank(video.getString("url")) == null)
            throw new IllegalStateException("可灵任务已完成，但未返回视频地址");
        result.setVideoUrl(video.getString("url"));
        result.setThumbnailUrl(pickFirstNonBlank(video.getString("cover_url"), data.getString("thumbnail_url")));
        return result;
    }

    private String createKlingJwt()
    {
        String ak = pickFirstNonBlank(klingAccessKey, klingApiKey);
        String sk = klingSecretKey;
        if (ak == null || sk == null || sk.trim().isEmpty())
        {
            throw new RuntimeException("可灵JWT鉴权缺少access-key或secret-key配置");
        }
        long now = Instant.now().getEpochSecond();
        long exp = now + Math.max(300L, klingJwtExpireSeconds);

        Map<String, Object> header = new LinkedHashMap<>();
        header.put("alg", "HS256");
        header.put("typ", "JWT");
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("iss", ak);
        payload.put("nbf", now - 5);
        payload.put("exp", exp);

        String encodedHeader = base64UrlEncode(JSON.toJSONString(header).getBytes(StandardCharsets.UTF_8));
        String encodedPayload = base64UrlEncode(JSON.toJSONString(payload).getBytes(StandardCharsets.UTF_8));
        String signingInput = encodedHeader + "." + encodedPayload;
        String signature = hmacSha256Base64Url(signingInput, sk);
        return signingInput + "." + signature;
    }

    /* ========== Mock 模式 ========== */

    private VideoTaskResult buildMockSubmitResult()
    {
        log.info("[Mock模式] 模拟提交AI视频生成任务");
        VideoTaskResult result = new VideoTaskResult();
        result.setExternalTaskId("mock-task-" + System.currentTimeMillis());
        result.setStatus("processing");
        return result;
    }

    private VideoTaskResult buildMockPollResult()
    {
        log.info("[Mock模式] 模拟AI视频生成完成");
        VideoTaskResult result = new VideoTaskResult();
        result.setStatus("done");
        result.setVideoUrl("/profile/video/mock_highlight.mp4");
        result.setThumbnailUrl("/profile/video/mock_thumbnail.jpg");
        result.setCostSeconds(8);
        return result;
    }

    /* ========== 工具方法 ========== */

    private String resolveProvider(String aiProvider)
    {
        return (aiProvider != null && !aiProvider.trim().isEmpty()) ? aiProvider : provider;
    }

    private String normalizeStatus(String rawStatus)
    {
        if (rawStatus == null)
        {
            return "processing";
        }
        String s = rawStatus.toLowerCase(Locale.ROOT);
        if (s.contains("success") || s.contains("succeed") || "done".equals(s) || s.contains("completed"))
        {
            return "done";
        }
        if (s.contains("fail") || s.contains("error") || s.contains("cancel"))
        {
            return "failed";
        }
        return "processing";
    }

    private String pickFirstNonBlank(String... values)
    {
        if (values == null) return null;
        for (String val : values)
        {
            if (val != null && !val.trim().isEmpty()) return val;
        }
        return null;
    }

    private String truncate(String s, int maxLen)
    {
        if (s == null) return "(null)";
        return s.length() <= maxLen ? s : s.substring(0, maxLen) + "...";
    }

    private String hmacSha256Base64Url(String content, String secret)
    {
        try
        {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return base64UrlEncode(mac.doFinal(content.getBytes(StandardCharsets.UTF_8)));
        }
        catch (Exception e)
        {
            throw new RuntimeException("生成JWT签名失败", e);
        }
    }

    private String base64UrlEncode(byte[] bytes)
    {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /**
     * 视频任务结果VO
     */
    public static class VideoTaskResult
    {
        private String externalTaskId;
        private String status;
        private String videoUrl;
        private String thumbnailUrl;
        private Integer costSeconds;
        private String errorMsg;

        public String getExternalTaskId() { return externalTaskId; }
        public void setExternalTaskId(String externalTaskId) { this.externalTaskId = externalTaskId; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getVideoUrl() { return videoUrl; }
        public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }
        public String getThumbnailUrl() { return thumbnailUrl; }
        public void setThumbnailUrl(String thumbnailUrl) { this.thumbnailUrl = thumbnailUrl; }
        public Integer getCostSeconds() { return costSeconds; }
        public void setCostSeconds(Integer costSeconds) { this.costSeconds = costSeconds; }
        public String getErrorMsg() { return errorMsg; }
        public void setErrorMsg(String errorMsg) { this.errorMsg = errorMsg; }
    }
}
