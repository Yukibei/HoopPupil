package hoop.ballshow.ai.client;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import hoop.ballshow.common.exception.ServiceException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StreamUtils;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import javax.servlet.http.HttpServletResponse;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Supplier;

@Component
public class VideoClipClient
{
    private static final Logger log = LoggerFactory.getLogger(VideoClipClient.class);

    @Value("${ballshow.reid-service-url:http://localhost:8000}")
    private String reidServiceUrl;

    @Value("${ai-video.clip.connect-timeout-ms:10000}")
    private int connectTimeoutMs;

    @Value("${ai-video.clip.upload-read-timeout-ms:300000}")
    private int uploadReadTimeoutMs;

    @Value("${ai-video.clip.process-read-timeout-ms:1800000}")
    private int processReadTimeoutMs;

    @Value("${ai-video.clip.retry-attempts:3}")
    private int retryAttempts;

    @Value("${ai-video.clip.retry-backoff-ms:4000}")
    private int retryBackoffMs;

    @Autowired
    private ObjectMapper objectMapper;

    private volatile RestTemplate uploadRestTemplate;
    private volatile RestTemplate processRestTemplate;

    private RestTemplate getUploadRestTemplate()
    {
        if (uploadRestTemplate == null)
        {
            synchronized (this)
            {
                if (uploadRestTemplate == null)
                {
                    uploadRestTemplate = createRestTemplate(uploadReadTimeoutMs, "upload");
                }
            }
        }
        return uploadRestTemplate;
    }

    private RestTemplate getProcessRestTemplate()
    {
        if (processRestTemplate == null)
        {
            synchronized (this)
            {
                if (processRestTemplate == null)
                {
                    processRestTemplate = createRestTemplate(processReadTimeoutMs, "process");
                }
            }
        }
        return processRestTemplate;
    }

    private RestTemplate createRestTemplate(int readTimeoutMs, String purpose)
    {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(connectTimeoutMs);
        factory.setReadTimeout(readTimeoutMs);
        log.info(
            "VideoClipClient 初始化 {} RestTemplate (connectTimeout={}ms, readTimeout={}ms)",
            purpose,
            connectTimeoutMs,
            readTimeoutMs
        );
        return new RestTemplate(factory);
    }

    public String uploadVideo(MultipartFile file)
    {
        if (file == null || file.isEmpty())
        {
            throw new IllegalArgumentException("video file must not be empty");
        }
        try
        {
            return uploadVideo(file.getOriginalFilename(), file.getBytes());
        }
        catch (IOException e)
        {
            throw new RuntimeException("failed to read uploaded video: " + e.getMessage(), e);
        }
    }

    public String uploadVideo(File file)
    {
        if (file == null || !file.exists() || !file.isFile())
        {
            throw new IllegalArgumentException("video file does not exist");
        }
        try
        {
            return uploadVideo(file.getName(), Files.readAllBytes(file.toPath()));
        }
        catch (IOException e)
        {
            throw new RuntimeException("failed to read local video file: " + e.getMessage(), e);
        }
    }

    public Map<String, Object> processClip(String clipType, String inputPath, String outputDir, String configJson)
    {
        Map<String, Object> config = parseConfig(configJson);
        Map<String, Object> payload = new HashMap<String, Object>();
        payload.put("clip_type", clipType);
        payload.put("input_path", inputPath);
        payload.put("output_dir", outputDir);
        payload.put("config", config);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> requestEntity = new HttpEntity<Map<String, Object>>(payload, headers);
        String url = reidServiceUrl + "/clip/process";
        long startedAt = System.currentTimeMillis();
        log.info(
            "调用 clip/process: clipType={}, inputPath={}, outputDir={}, config={}",
            clipType,
            inputPath,
            outputDir,
            summarizeConfig(config)
        );
        @SuppressWarnings("unchecked") Map<String, Object> response = executeWithTransientRetry(
            "clip/process",
            () -> getProcessRestTemplate().postForObject(
                url,
                requestEntity,
                Map.class
            )
        );
        Map<String, Object> safeResponse = response != null ? response : Collections.<String, Object>emptyMap();
        log.info(
            "clip/process 返回: elapsed={}ms, status={}, phase={}, outputPath={}, cachePath={}",
            System.currentTimeMillis() - startedAt,
            safeResponse.get("status"),
            safeResponse.get("phase"),
            safeResponse.get("output_path"),
            safeResponse.get("cache_path")
        );
        return safeResponse;
    }

    public void streamPreview(MultipartFile file, HttpServletResponse output)
    {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(connectTimeoutMs);
        factory.setReadTimeout(uploadReadTimeoutMs);
        factory.setBufferRequestBody(false);
        RestTemplate client = new RestTemplate(factory);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        MultiValueMap<String, Object> parts = new LinkedMultiValueMap<>();
        parts.add("file", file.getResource());
        HttpEntity<MultiValueMap<String, Object>> request = new HttpEntity<>(parts, headers);
        try
        {
            client.execute(reidServiceUrl + "/clip/preview", HttpMethod.POST, client.httpEntityCallback(request), response -> {
                output.setContentType("video/mp4");
                output.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
                long length = response.getHeaders().getContentLength();
                if (length >= 0)
                {
                    output.setContentLengthLong(length);
                }
                StreamUtils.copy(response.getBody(), output.getOutputStream());
                return null;
            });
        }
        catch (RestClientResponseException error)
        {
            String message = "视频服务暂时无法生成兼容预览。";
            try
            {
                message = objectMapper.readTree(error.getResponseBodyAsByteArray()).path("detail").asText(message);
            }
            catch (IOException invalidResponse)
            {
                log.warn("视频预览服务返回无效的错误响应，状态码 {}", error.getRawStatusCode());
            }
            throw new ServiceException(message);
        }
        catch (ResourceAccessException error)
        {
            log.warn("无法读取视频预览服务响应", error);
            if (!output.isCommitted())
            {
                output.resetBuffer();
                output.setHeader(HttpHeaders.CONTENT_LENGTH, null);
                throw new ServiceException("无法连接视频服务或预览生成超时，请重试。");
            }
        }
    }

    private String uploadVideo(final String filename, byte[] bytes)
    {
        if (bytes == null || bytes.length == 0)
        {
            throw new IllegalArgumentException("video bytes must not be empty");
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<String, Object>();
        body.add("file", new ByteArrayResource(bytes)
        {
            @Override
            public String getFilename()
            {
                return filename == null || filename.trim().isEmpty() ? "clip.mp4" : filename;
            }
        });

        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<MultiValueMap<String, Object>>(body, headers);
        @SuppressWarnings("unchecked") Map<String, Object> response = executeWithTransientRetry(
            "clip/upload",
            () -> getUploadRestTemplate().postForObject(
                reidServiceUrl + "/clip/upload",
                requestEntity,
                Map.class
            )
        );
        if (response == null || response.get("path") == null)
        {
            throw new IllegalStateException("python clip service did not return upload path");
        }
        return response.get("path").toString();
    }

    private <T> T executeWithTransientRetry(String operation, Supplier<T> request)
    {
        int maxAttempts = Math.max(1, retryAttempts);
        for (int attempt = 1; attempt <= maxAttempts; attempt++)
        {
            try
            {
                return request.get();
            }
            catch (ResourceAccessException ex)
            {
                if (!isTransientConnectionIssue(ex) || attempt >= maxAttempts)
                {
                    throw ex;
                }
                long waitMs = (long) retryBackoffMs * attempt;
                log.warn(
                    "{} 短暂失败，准备第 {} 次重试，等待 {}ms: {}",
                    operation,
                    attempt + 1,
                    waitMs,
                    ex.getMessage()
                );
                sleepBeforeRetry(waitMs);
            }
        }
        throw new IllegalStateException("retry loop exited unexpectedly for " + operation);
    }

    private boolean isTransientConnectionIssue(ResourceAccessException ex)
    {
        String message = ex.getMessage();
        if (message == null)
        {
            return false;
        }
        String normalized = message.toLowerCase();
        return normalized.contains("connection refused")
            || normalized.contains("connection reset")
            || normalized.contains("failed to respond")
            || normalized.contains("unexpected end of file");
    }

    private void sleepBeforeRetry(long waitMs)
    {
        try
        {
            Thread.sleep(waitMs);
        }
        catch (InterruptedException ex)
        {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("retry sleep interrupted", ex);
        }
    }

    private Map<String, Object> parseConfig(String configJson)
    {
        if (configJson == null || configJson.trim().isEmpty())
        {
            return Collections.<String, Object>emptyMap();
        }
        try
        {
            return objectMapper.readValue(configJson, new TypeReference<Map<String, Object>>() {});
        }
        catch (IOException e)
        {
            throw new IllegalArgumentException("config is not valid JSON: " + e.getMessage(), e);
        }
    }

    private Map<String, Object> summarizeConfig(Map<String, Object> config)
    {
        if (config == null || config.isEmpty())
        {
            return Collections.<String, Object>emptyMap();
        }
        Map<String, Object> summary = new HashMap<String, Object>();
        copyIfPresent(config, summary, "detect_only", "detectOnly");
        copyIfPresent(config, summary, "skip_detect", "skipDetect");
        copyIfPresent(config, summary, "detect_interval", "detectInterval");
        copyIfPresent(config, summary, "reid_interval", "reidInterval");
        copyIfPresent(config, summary, "clip_count", "clipCount");
        copyIfPresent(config, summary, "target_player_id", "targetPlayerId");
        copyIfPresent(config, summary, "target_img_id", "targetImgId");
        return summary;
    }

    private void copyIfPresent(Map<String, Object> source, Map<String, Object> target, String key, String altKey)
    {
        if (source.containsKey(key))
        {
            target.put(key, source.get(key));
            return;
        }
        if (altKey != null && source.containsKey(altKey))
        {
            target.put(key, source.get(altKey));
        }
    }
}
