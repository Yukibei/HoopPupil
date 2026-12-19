package hoop.ballshow.pose.client.support;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.pose.client.manifest.PosePosterManifestResolver;
import hoop.ballshow.pose.client.mock.PoseMockDataBuilder;
import hoop.ballshow.pose.client.parser.PoseApiResponseParser;
import hoop.ballshow.pose.vo.EnhancedAnalyzeVO;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.PoseMatchVO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;

public final class PoseBaseApiSupport
{
    private static final Logger log = LoggerFactory.getLogger(PoseBaseApiSupport.class);

    private final boolean mockMode;
    private final PoseMockDataBuilder mockDataBuilder;
    private final PosePosterManifestResolver posePosterManifestResolver;
    private final PoseApiResponseParser responseParser;
    private final PoseApiHttpSupport httpSupport;

    public PoseBaseApiSupport(
        boolean mockMode,
        PoseMockDataBuilder mockDataBuilder,
        PosePosterManifestResolver posePosterManifestResolver,
        PoseApiResponseParser responseParser,
        PoseApiHttpSupport httpSupport
    )
    {
        this.mockMode = mockMode;
        this.mockDataBuilder = mockDataBuilder;
        this.posePosterManifestResolver = posePosterManifestResolver;
        this.responseParser = responseParser;
        this.httpSupport = httpSupport;
    }

    public PoseAnalyzeVO analyzeAction(byte[] imageBytes)
    {
        if (mockMode)
        {
            return mockDataBuilder.buildAnalyzeResult();
        }
        try
        {
            return responseParser.parseAnalyzeResponse(httpSupport.postImage("/analyze", imageBytes).getBody());
        }
        catch (Exception e)
        {
            log.error("Pose analyze request failed: {}", e.getMessage(), e);
            throw new RuntimeException("Pose analyze service failed: " + e.getMessage(), e);
        }
    }

    public PoseMatchVO matchStar(byte[] imageBytes)
    {
        if (mockMode)
        {
            return mockDataBuilder.buildMatchResult();
        }
        try
        {
            return responseParser.parseMatchResponse(
                httpSupport.postImage("/match", imageBytes).getBody(),
                this::resolveTemplateImage
            );
        }
        catch (Exception e)
        {
            log.error("Pose match request failed: {}", e.getMessage(), e);
            throw new RuntimeException("Pose match service failed: " + e.getMessage(), e);
        }
    }

    public List<PoseAnalyzeVO.KeypointItem> extractFeatures(byte[] imageBytes)
    {
        if (mockMode)
        {
            PoseAnalyzeVO vo = mockDataBuilder.buildAnalyzeResult();
            return vo.getKeypoints();
        }
        try
        {
            JSONObject json = JSON.parseObject(httpSupport.postImage("/extract-features", imageBytes).getBody());
            return responseParser.parseKeypointsArray(json.getJSONArray("keypoints"));
        }
        catch (Exception e)
        {
            log.error("Pose keypoint extraction failed: {}", e.getMessage(), e);
            throw new RuntimeException("Pose keypoint extraction failed: " + e.getMessage(), e);
        }
    }

    public List<Double> embedding(byte[] imageBytes)
    {
        if (mockMode)
        {
            return new ArrayList<>();
        }
        try
        {
            JSONObject json = JSON.parseObject(httpSupport.postImage("/embedding", imageBytes).getBody());
            JSONArray arr = json.getJSONArray("embedding");
            List<Double> embedding = new ArrayList<>();
            if (arr != null)
            {
                for (int i = 0; i < arr.size(); i++)
                {
                    embedding.add(arr.getDouble(i));
                }
            }
            return embedding;
        }
        catch (Exception e)
        {
            log.error("Pose embedding request failed: {}", e.getMessage(), e);
            throw new RuntimeException("Pose embedding service failed: " + e.getMessage(), e);
        }
    }

    public EnhancedAnalyzeVO analyzeEnhanced(byte[] imageBytes)
    {
        if (mockMode)
        {
            return mockDataBuilder.buildEnhancedResult();
        }
        try
        {
            return responseParser.parseEnhancedResponse(httpSupport.postImage("/analyze/enhanced", imageBytes).getBody());
        }
        catch (Exception e)
        {
            log.error("Pose enhanced analyze request failed: {}", e.getMessage(), e);
            throw new RuntimeException("Pose enhanced analyze service failed: " + e.getMessage(), e);
        }
    }

    private String resolveTemplateImage(String templateImg, String starName, String actionType)
    {
        if (posePosterManifestResolver == null)
        {
            return StringUtils.hasText(templateImg) ? templateImg.trim() : "";
        }
        return posePosterManifestResolver.resolveTemplateImage(templateImg, starName, actionType);
    }
}
