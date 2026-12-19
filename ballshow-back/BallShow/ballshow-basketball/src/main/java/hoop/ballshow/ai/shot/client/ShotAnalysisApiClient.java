package hoop.ballshow.ai.shot.client;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.ai.shot.domain.ShotAnalysisApiResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.io.File;

/**
 * 投篮 AI 分析 API 客户端（含独立的长超时 RestTemplate）
 *
 * @author ballshow
 */
@Component
public class ShotAnalysisApiClient
{
    private static final Logger log = LoggerFactory.getLogger(ShotAnalysisApiClient.class);

    /** 视频分析可能需要数分钟，读超时设为 5 分钟 */
    private static final int READ_TIMEOUT_MS = 300_000;
    private static final int CONNECT_TIMEOUT_MS = 10_000;

    @Value("${reid.api.url:http://localhost:8000/reid/query}")
    private String reidApiUrl;

    private volatile RestTemplate longTimeoutTemplate;

    private RestTemplate getTemplate()
    {
        if (longTimeoutTemplate == null)
        {
            synchronized (this)
            {
                if (longTimeoutTemplate == null)
                {
                    SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
                    factory.setConnectTimeout(CONNECT_TIMEOUT_MS);
                    factory.setReadTimeout(READ_TIMEOUT_MS);
                    longTimeoutTemplate = new RestTemplate(factory);
                    log.info("投篮分析专用 RestTemplate 初始化 (readTimeout={}ms)", READ_TIMEOUT_MS);
                }
            }
        }
        return longTimeoutTemplate;
    }

    public ShotAnalysisApiResult analyzeVideo(File videoFile, int frameInterval)
    {
        String baseUrl = extractBaseUrl(reidApiUrl);
        String url = baseUrl + "/shot/analyze-video";
        log.info("调用投篮分析 API: {} (文件={}, interval={})", url, videoFile.getName(), frameInterval);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new FileSystemResource(videoFile));
        body.add("frame_interval", frameInterval);
        body.add("include_frame_images", true);
        HttpEntity<MultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);

        ResponseEntity<String> response = getTemplate().exchange(url, HttpMethod.POST, entity, String.class);
        if (response.getStatusCode() != HttpStatus.OK)
        {
            log.error("投篮分析 API 状态码异常: {}", response.getStatusCode());
            throw new RuntimeException("投篮分析 API 状态码: " + response.getStatusCode());
        }
        String responseBody = response.getBody();
        if (responseBody == null || responseBody.isEmpty())
        {
            log.error("投篮分析 API 返回空 body");
            throw new RuntimeException("投篮分析 API 返回空响应体");
        }
        log.info("投篮分析 API 响应长度: {} 字符", responseBody.length());

        ShotAnalysisApiResult result = JSON.parseObject(responseBody, ShotAnalysisApiResult.class);
        if (result == null)
        {
            log.error("JSON 反序列化失败，body 前200字符: {}", responseBody.substring(0, Math.min(200, responseBody.length())));
            throw new RuntimeException("投篮分析结果 JSON 反序列化失败");
        }
        log.info("投篮分析结果: events={}, clusters={}", result.getEvents() != null ? result.getEvents().size() : 0,
                result.getClusters() != null ? result.getClusters().size() : 0);
        return result;
    }

    private String extractBaseUrl(String fullUrl)
    {
        if (fullUrl == null)
        {
            return "http://localhost:8000";
        }
        int idx = fullUrl.indexOf("/reid");
        return idx > 0 ? fullUrl.substring(0, idx) : fullUrl;
    }
}
