package hoop.ballshow.ai.action.client;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.ai.action.vo.ActionClassifyVO;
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
import java.util.Map;

/**
 * PP-TSM 篮球动作识别 API 客户端
 * <p>
 * 调用 Python 算法服务 /action/classify 接口，
 * 对视频片段进行 7 类篮球动作分类（三分球/两分球/扣篮/罚球/跳球/盖帽/抢断）。
 *
 * @author ballshow
 */
@Component
public class ActionRecognitionApiClient
{
    private static final Logger log = LoggerFactory.getLogger(ActionRecognitionApiClient.class);

    /** 视频处理超时 5 分钟 */
    private static final int READ_TIMEOUT_MS = 300_000;
    private static final int CONNECT_TIMEOUT_MS = 10_000;
    private static final int HEALTH_TIMEOUT_MS = 2_000;

    @Value("${reid.api.url:http://localhost:8000/reid/query}")
    private String reidApiUrl;

    private volatile RestTemplate longTimeoutTemplate;
    private volatile RestTemplate healthTemplate;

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
                    log.info("动作识别专用 RestTemplate 初始化 (readTimeout={}ms)", READ_TIMEOUT_MS);
                }
            }
        }
        return longTimeoutTemplate;
    }

    private RestTemplate getHealthTemplate()
    {
        if (healthTemplate == null)
        {
            synchronized (this)
            {
                if (healthTemplate == null)
                {
                    SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
                    factory.setConnectTimeout(HEALTH_TIMEOUT_MS);
                    factory.setReadTimeout(HEALTH_TIMEOUT_MS);
                    healthTemplate = new RestTemplate(factory);
                }
            }
        }
        return healthTemplate;
    }

    /**
     * 对视频文件进行篮球动作分类
     *
     * @param videoFile 视频文件
     * @return 分类结果
     */
    public ActionClassifyVO classifyVideo(File videoFile)
    {
        return classifyVideo(videoFile, 0.0, -1.0);
    }

    /**
     * 对视频文件的指定时间段进行篮球动作分类
     *
     * @param videoFile  视频文件
     * @param clipStart  开始时间（秒），0 表示从头开始
     * @param clipEnd    结束时间（秒），-1 表示到结尾
     * @return 分类结果
     */
    public ActionClassifyVO classifyVideo(File videoFile, double clipStart, double clipEnd)
    {
        String baseUrl = extractBaseUrl(reidApiUrl);
        String url = baseUrl + "/action/classify";
        log.info("调用动作识别 API: {} (文件={}, start={}, end={})", url, videoFile.getName(), clipStart, clipEnd);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new FileSystemResource(videoFile));
        body.add("clip_start", clipStart);
        body.add("clip_end", clipEnd);
        HttpEntity<MultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);

        ResponseEntity<String> response = getTemplate().exchange(url, HttpMethod.POST, entity, String.class);
        if (response.getStatusCode() != HttpStatus.OK)
        {
            log.error("动作识别 API 状态码异常: {}", response.getStatusCode());
            throw new RuntimeException("动作识别 API 状态码: " + response.getStatusCode());
        }
        String responseBody = response.getBody();
        if (responseBody == null || responseBody.isEmpty())
        {
            log.error("动作识别 API 返回空 body");
            throw new RuntimeException("动作识别 API 返回空响应体");
        }
        log.info("动作识别 API 响应长度: {} 字符", responseBody.length());

        ActionClassifyVO result = JSON.parseObject(responseBody, ActionClassifyVO.class);
        if (result == null)
        {
            log.error("JSON 反序列化失败，body 前200字符: {}",
                    responseBody.substring(0, Math.min(200, responseBody.length())));
            throw new RuntimeException("动作识别结果 JSON 反序列化失败");
        }
        if (result.getPrediction() != null)
        {
            log.info("动作识别结果: action={}, confidence={}, cost={}ms",
                    result.getPrediction().getActionType(),
                    result.getPrediction().getConfidence(),
                    result.getCostMs());
        }
        return result;
    }

    /**
     * 检查动作识别模块是否可用
     *
     * @return true 表示可用
     */
    public boolean isAvailable()
    {
        String baseUrl = extractBaseUrl(reidApiUrl);
        String url = baseUrl + "/action/health";
        try
        {
            ResponseEntity<String> response = getHealthTemplate().getForEntity(url, String.class);
            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null)
            {
                Map<?, ?> body = JSON.parseObject(response.getBody(), Map.class);
                return "ok".equals(body.get("status"));
            }
        }
        catch (Exception e)
        {
            log.debug("动作识别模块不可用: {}", e.getMessage());
        }
        return false;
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
