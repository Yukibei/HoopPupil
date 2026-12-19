package hoop.ballshow.pose.client.stgcn;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.stgcn.PoseStgcnAnalyzeVO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.RestTemplate;

import javax.annotation.Resource;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Component
public class PoseStgcnApiClient
{
    private static final Logger log = LoggerFactory.getLogger(PoseStgcnApiClient.class);

    @Value("${pose.api.url:}")
    private String poseApiUrl;

    @Value("${pose.api.mock:${reid.api.mock:true}}")
    private boolean mockMode;

    @Value("${ballshow.reid-service-url:http://localhost:8000}")
    private String algorithmServiceBaseUrl;

    @Resource
    private RestTemplate restTemplate;

    @Resource
    private RestTemplate poseVideoRestTemplate;

    private final PoseStgcnResponseParser responseParser = new PoseStgcnResponseParser();

    public PoseStgcnAnalyzeVO analyzeImage(byte[] imageBytes)
    {
        if (mockMode)
        {
            return buildMockResult(false);
        }

        String url = buildPoseUrl("/analyze/stgcn");
        try
        {
            return parseResponse(doMultipartPost(restTemplate, url, imageBytes, "upload.jpg").getBody());
        }
        catch (RestClientResponseException e)
        {
            log.error("ST-GCN image analyze failed: status={}, body={}", e.getRawStatusCode(), e.getResponseBodyAsString(), e);
            throw new ServiceException(buildRemoteErrorMessage("ST-GCN 图片分析服务调用失败", e));
        }
        catch (Exception e)
        {
            log.error("ST-GCN image analyze failed: {}", e.getMessage(), e);
            throw new ServiceException("ST-GCN 图片分析服务调用失败: " + e.getMessage());
        }
    }

    public PoseStgcnAnalyzeVO analyzeVideo(byte[] videoBytes)
    {
        if (mockMode)
        {
            return buildMockResult(true);
        }

        String url = buildPoseUrl("/analyze/stgcn/video");
        try
        {
            return parseResponse(doMultipartPost(resolveVideoRestTemplate(), url, videoBytes, "upload.mp4").getBody());
        }
        catch (RestClientResponseException e)
        {
            log.error("ST-GCN video analyze failed: status={}, body={}", e.getRawStatusCode(), e.getResponseBodyAsString(), e);
            throw new ServiceException(buildRemoteErrorMessage("ST-GCN 视频分析服务调用失败", e));
        }
        catch (Exception e)
        {
            log.error("ST-GCN video analyze failed: {}", e.getMessage(), e);
            throw new ServiceException("ST-GCN 视频分析服务调用失败: " + e.getMessage());
        }
    }

    private PoseStgcnAnalyzeVO parseResponse(String responseBody)
    {
        return responseParser.parse(responseBody);
    }

    private ResponseEntity<String> doMultipartPost(
        RestTemplate requestTemplate,
        String url,
        byte[] fileBytes,
        String filename
    )
    {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", createFileResource(fileBytes, filename));

        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
        ResponseEntity<String> response = requestTemplate.exchange(url, HttpMethod.POST, requestEntity, String.class);
        if (!response.getStatusCode().is2xxSuccessful())
        {
            throw new ServiceException("算法服务返回异常: " + response.getStatusCode());
        }
        return response;
    }

    private ByteArrayResource createFileResource(byte[] fileBytes, String filename)
    {
        return new ByteArrayResource(fileBytes)
        {
            @Override
            public String getFilename()
            {
                return filename;
            }
        };
    }

    private RestTemplate resolveVideoRestTemplate()
    {
        return poseVideoRestTemplate != null ? poseVideoRestTemplate : restTemplate;
    }

    private String buildRemoteErrorMessage(String prefix, RestClientResponseException e)
    {
        String detail = extractResponseDetail(e.getResponseBodyAsString());
        if (!StringUtils.hasText(detail))
        {
            detail = e.getStatusText();
        }
        if (!StringUtils.hasText(detail))
        {
            detail = e.getMessage();
        }
        return prefix + ": " + detail;
    }

    private String extractResponseDetail(String responseBody)
    {
        if (!StringUtils.hasText(responseBody))
        {
            return "";
        }

        try
        {
            JSONObject json = JSON.parseObject(responseBody);
            String detail = json.getString("detail");
            if (StringUtils.hasText(detail))
            {
                return detail;
            }

            JSONArray detailArray = json.getJSONArray("detail");
            if (detailArray != null && !detailArray.isEmpty())
            {
                Object first = detailArray.get(0);
                if (first instanceof JSONObject)
                {
                    String message = ((JSONObject) first).getString("msg");
                    if (StringUtils.hasText(message))
                    {
                        return message;
                    }
                }
                return detailArray.toJSONString();
            }

            String message = json.getString("msg");
            if (StringUtils.hasText(message))
            {
                return message;
            }
        }
        catch (Exception ignored)
        {
            return responseBody;
        }

        return responseBody;
    }

    private String buildPoseUrl(String path)
    {
        String baseUrl = poseApiUrl;
        if (!StringUtils.hasText(baseUrl))
        {
            baseUrl = joinUrl(algorithmServiceBaseUrl, "/pose");
        }
        return joinUrl(baseUrl, path);
    }

    private String joinUrl(String baseUrl, String path)
    {
        String normalizedBase = StringUtils.hasText(baseUrl) ? baseUrl.trim() : "http://localhost:8000";
        String normalizedPath = path.startsWith("/") ? path : "/" + path;
        if (normalizedBase.endsWith("/"))
        {
            normalizedBase = normalizedBase.substring(0, normalizedBase.length() - 1);
        }
        return normalizedBase + normalizedPath;
    }

    private PoseStgcnAnalyzeVO buildMockResult(boolean videoMode)
    {
        PoseStgcnAnalyzeVO vo = new PoseStgcnAnalyzeVO();
        vo.setActionType(videoMode ? "shoot" : "defend");
        vo.setActionLabel(videoMode ? "投篮" : "防守");
        vo.setConfidence(new BigDecimal("0.864"));
        vo.setNtuClassName("shooting");
        vo.setNtuConfidence(new BigDecimal("0.781"));
        vo.setMethod("stgcn_mock");
        vo.setCostMs(videoMode ? 1680 : 420);
        vo.setTotalFrames(videoMode ? 42 : 1);
        vo.setVideoDuration(videoMode ? new BigDecimal("1.40") : null);

        List<PoseStgcnAnalyzeVO.TopPredictionItem> topItems = new ArrayList<>();
        topItems.add(buildTopPrediction("shooting", "0.864"));
        topItems.add(buildTopPrediction("passing", "0.091"));
        topItems.add(buildTopPrediction("guarding", "0.045"));
        vo.setTop5Ntu(topItems);

        List<PoseStgcnAnalyzeVO.PlaybackFrameItem> playbackFrames = new ArrayList<>();
        playbackFrames.add(buildPlaybackFrame(0, "0.000", 0.00));
        if (videoMode)
        {
            playbackFrames.add(buildPlaybackFrame(12, "0.400", 0.02));
            playbackFrames.add(buildPlaybackFrame(24, "0.800", -0.01));
            playbackFrames.add(buildPlaybackFrame(36, "1.200", -0.03));
        }
        vo.setPlaybackFrames(playbackFrames);
        return vo;
    }

    private PoseStgcnAnalyzeVO.TopPredictionItem buildTopPrediction(String label, String confidence)
    {
        PoseStgcnAnalyzeVO.TopPredictionItem item = new PoseStgcnAnalyzeVO.TopPredictionItem();
        item.setLabel(label);
        item.setConfidence(new BigDecimal(confidence));
        return item;
    }

    private PoseStgcnAnalyzeVO.PlaybackFrameItem buildPlaybackFrame(int frameIndex, String timestamp, double shift)
    {
        PoseStgcnAnalyzeVO.PlaybackFrameItem item = new PoseStgcnAnalyzeVO.PlaybackFrameItem();
        item.setFrameIndex(frameIndex);
        item.setTimestampSec(new BigDecimal(timestamp));
        item.setKeypoints(buildMockKeypoints(shift));
        return item;
    }

    private List<PoseAnalyzeVO.KeypointItem> buildMockKeypoints(double shift)
    {
        List<PoseAnalyzeVO.KeypointItem> keypoints = new ArrayList<>();
        keypoints.add(buildKeypoint("nose", 0.49 + shift * 0.2, 0.14));
        keypoints.add(buildKeypoint("left_shoulder", 0.41 + shift, 0.28));
        keypoints.add(buildKeypoint("right_shoulder", 0.57 + shift, 0.27));
        keypoints.add(buildKeypoint("left_elbow", 0.36 + shift, 0.42));
        keypoints.add(buildKeypoint("right_elbow", 0.63 + shift, 0.39));
        keypoints.add(buildKeypoint("left_wrist", 0.33 + shift, 0.56));
        keypoints.add(buildKeypoint("right_wrist", 0.69 + shift, 0.32));
        keypoints.add(buildKeypoint("left_hip", 0.45 + shift, 0.56));
        keypoints.add(buildKeypoint("right_hip", 0.56 + shift, 0.56));
        keypoints.add(buildKeypoint("left_knee", 0.45 + shift, 0.76));
        keypoints.add(buildKeypoint("right_knee", 0.59 + shift, 0.72));
        keypoints.add(buildKeypoint("left_ankle", 0.43 + shift, 0.92));
        keypoints.add(buildKeypoint("right_ankle", 0.61 + shift, 0.88));
        return keypoints;
    }

    private PoseAnalyzeVO.KeypointItem buildKeypoint(String name, double x, double y)
    {
        PoseAnalyzeVO.KeypointItem item = new PoseAnalyzeVO.KeypointItem();
        item.setName(name);
        item.setX(x);
        item.setY(y);
        item.setConfidence(0.92);
        return item;
    }
}
