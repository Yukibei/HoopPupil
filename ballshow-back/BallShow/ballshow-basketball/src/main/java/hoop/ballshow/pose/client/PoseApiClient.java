package hoop.ballshow.pose.client;

import hoop.ballshow.pose.client.manifest.PosePosterManifestResolver;
import hoop.ballshow.pose.client.mock.PoseMockDataBuilder;
import hoop.ballshow.pose.client.parser.PoseApiResponseParser;
import hoop.ballshow.pose.client.support.PoseApiHttpSupport;
import hoop.ballshow.pose.client.support.PoseBaseApiSupport;
import hoop.ballshow.pose.client.support.PoseP1ApiSupport;
import hoop.ballshow.pose.vo.EnhancedAnalyzeVO;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.PoseDynamicsVO;
import hoop.ballshow.pose.vo.PoseMatchVO;
import hoop.ballshow.pose.vo.PoseShootingAnalyzeVO;
import hoop.ballshow.pose.vo.PoseShootingProfileRequest;
import hoop.ballshow.pose.vo.PoseShootingProfileVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import javax.annotation.Resource;
import java.util.List;

@Component
public class PoseApiClient
{
    @Value("${pose.api.url:}")
    private String poseApiUrl;

    @Value("${pose.api.mock:${reid.api.mock:true}}")
    private boolean mockMode;

    public boolean isMockMode() { return mockMode; }

    @Value("${ballshow.reid-service-url:http://localhost:8000}")
    private String algorithmServiceBaseUrl;

    @Resource
    private RestTemplate restTemplate;

    @Resource
    private RestTemplate poseImageRestTemplate;

    @Resource
    private RestTemplate poseVideoRestTemplate;

    @Resource
    private PoseMockDataBuilder mockDataBuilder;

    @Resource
    private PosePosterManifestResolver posePosterManifestResolver;

    private final PoseApiResponseParser responseParser = new PoseApiResponseParser();

    public PoseAnalyzeVO analyzeAction(byte[] imageBytes)
    {
        return createBaseSupport().analyzeAction(imageBytes);
    }

    public PoseMatchVO matchStar(byte[] imageBytes)
    {
        return createBaseSupport().matchStar(imageBytes);
    }

    public List<PoseAnalyzeVO.KeypointItem> extractFeatures(byte[] imageBytes)
    {
        return createBaseSupport().extractFeatures(imageBytes);
    }

    public List<Double> embedding(byte[] imageBytes)
    {
        return createBaseSupport().embedding(imageBytes);
    }

    public EnhancedAnalyzeVO analyzeEnhanced(byte[] imageBytes)
    {
        return createBaseSupport().analyzeEnhanced(imageBytes);
    }

    public VideoAnalyzeVO analyzeVideo(byte[] videoBytes)
    {
        return createP1Support().analyzeVideo(videoBytes);
    }

    public PoseDynamicsVO analyzeDynamics(byte[] videoBytes)
    {
        return createP1Support().analyzeDynamics(videoBytes);
    }

    public PoseShootingAnalyzeVO analyzeShooting(byte[] videoBytes, String templateName)
    {
        return createP1Support().analyzeShooting(videoBytes, templateName);
    }

    public PoseShootingProfileVO buildShootingProfile(PoseShootingProfileRequest request)
    {
        return createP1Support().buildShootingProfile(request);
    }

    private PoseBaseApiSupport createBaseSupport()
    {
        return new PoseBaseApiSupport(
            mockMode,
            mockDataBuilder,
            posePosterManifestResolver,
            responseParser,
            createHttpSupport()
        );
    }

    private PoseP1ApiSupport createP1Support()
    {
        return new PoseP1ApiSupport(
            mockMode,
            mockDataBuilder,
            responseParser,
            createHttpSupport()
        );
    }

    private PoseApiHttpSupport createHttpSupport()
    {
        return new PoseApiHttpSupport(
            poseApiUrl,
            algorithmServiceBaseUrl,
            restTemplate,
            poseImageRestTemplate,
            poseVideoRestTemplate
        );
    }

    private VideoAnalyzeVO parseVideoResponse(String responseBody)
    {
        return responseParser.parseVideoResponse(responseBody);
    }
}
