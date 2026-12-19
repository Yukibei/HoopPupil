package hoop.ballshow.pose.client.support;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.pose.client.mock.PoseMockDataBuilder;
import hoop.ballshow.pose.client.parser.PoseApiResponseParser;
import hoop.ballshow.pose.vo.PoseDynamicsVO;
import hoop.ballshow.pose.vo.PoseShootingAnalyzeVO;
import hoop.ballshow.pose.vo.PoseShootingProfileRequest;
import hoop.ballshow.pose.vo.PoseShootingProfileVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;

public final class PoseP1ApiSupport
{
    private static final Logger log = LoggerFactory.getLogger(PoseP1ApiSupport.class);

    private final PoseVideoActionResolver videoActionResolver = new PoseVideoActionResolver();
    private final boolean mockMode;
    private final PoseMockDataBuilder mockDataBuilder;
    private final PoseApiResponseParser responseParser;
    private final PoseApiHttpSupport httpSupport;

    public PoseP1ApiSupport(
        boolean mockMode,
        PoseMockDataBuilder mockDataBuilder,
        PoseApiResponseParser responseParser,
        PoseApiHttpSupport httpSupport
    )
    {
        this.mockMode = mockMode;
        this.mockDataBuilder = mockDataBuilder;
        this.responseParser = responseParser;
        this.httpSupport = httpSupport;
    }

    public VideoAnalyzeVO analyzeVideo(byte[] videoBytes)
    {
        if (mockMode)
        {
            return videoActionResolver.resolve(mockDataBuilder.buildVideoResult());
        }
        try
        {
            return videoActionResolver.resolve(
                responseParser.parseVideoResponse(httpSupport.postVideo("/analyze/video", videoBytes).getBody())
            );
        }
        catch (Exception e)
        {
            log.error("Pose video analyze request failed: {}", e.getMessage(), e);
            throw new RuntimeException("Pose video analyze service failed: " + e.getMessage(), e);
        }
    }

    public PoseDynamicsVO analyzeDynamics(byte[] videoBytes)
    {
        if (mockMode)
        {
            return responseParser.parseDynamicsResponse(
                "{"
                    + "\"dynamics\":{\"joint_angles\":{\"right_elbow\":[88.0,96.0]},\"timestamps\":[0.0,0.2],\"fps\":25.0,\"total_frames\":12},"
                    + "\"velocity\":{\"velocities\":{\"right_wrist\":[0.12,0.26]},\"peak_velocity_joint\":\"right_wrist\",\"peak_velocity_value\":0.26,\"peak_acceleration_joint\":\"right_elbow\",\"peak_acceleration_value\":0.44},"
                    + "\"cost_ms\":1280"
                    + "}"
            );
        }

        try
        {
            return responseParser.parseDynamicsResponse(httpSupport.postVideo("/dynamics", videoBytes).getBody());
        }
        catch (Exception e)
        {
            log.error("Pose dynamics request failed: {}", e.getMessage(), e);
            throw new RuntimeException("Pose dynamics service failed: " + e.getMessage(), e);
        }
    }

    public PoseShootingAnalyzeVO analyzeShooting(byte[] videoBytes, String templateName)
    {
        if (mockMode)
        {
            return responseParser.parseShootingAnalyzeResponse(
                "{"
                    + "\"template_name\":\"standard_jump_shot\","
                    + "\"overall_similarity\":84.5,"
                    + "\"joint_similarities\":{\"right_elbow\":86.0},"
                    + "\"joint_deviations\":{\"right_elbow\":12.5},"
                    + "\"key_frames\":[{\"frame_index\":8,\"timestamp\":0.32,\"stage_name\":\"release\",\"joint_angles\":{\"right_elbow\":92.0}}],"
                    + "\"feedback\":[\"淇濇寔鑲橀儴鎶捣\"],"
                    + "\"cost_ms\":1520"
                    + "}"
            );
        }

        MultiValueMap<String, Object> extraFields = new LinkedMultiValueMap<>();
        extraFields.add("template_name", StringUtils.hasText(templateName) ? templateName : "standard_jump_shot");
        try
        {
            return responseParser.parseShootingAnalyzeResponse(
                httpSupport.postVideo("/shooting/analyze", videoBytes, extraFields).getBody()
            );
        }
        catch (Exception e)
        {
            log.error("Pose shooting analyze request failed: {}", e.getMessage(), e);
            throw new RuntimeException("Pose shooting analyze service failed: " + e.getMessage(), e);
        }
    }

    public PoseShootingProfileVO buildShootingProfile(PoseShootingProfileRequest request)
    {
        if (mockMode)
        {
            return responseParser.parseShootingProfileResponse(
                "{"
                    + "\"total_shots\":3,"
                    + "\"avg_similarity\":82.1,"
                    + "\"consistency_score\":79.8,"
                    + "\"joint_avg_deviation\":{\"right_elbow\":10.4},"
                    + "\"joint_std_deviation\":{\"right_elbow\":2.1},"
                    + "\"joint_avg_similarity\":{\"right_elbow\":84.0},"
                    + "\"strongest_joint\":\"right_wrist\","
                    + "\"weakest_joint\":\"right_elbow\","
                    + "\"suggestions\":[\"鍑烘墜闃舵淇濇寔鎵嬭厱璺熼殢\"],"
                    + "\"cost_ms\":220"
                    + "}"
            );
        }

        try
        {
            return responseParser.parseShootingProfileResponse(
                httpSupport.postJson("/shooting/profile", JSON.toJSONString(request)).getBody()
            );
        }
        catch (Exception e)
        {
            log.error("Pose shooting profile request failed: {}", e.getMessage(), e);
            throw new RuntimeException("Pose shooting profile service failed: " + e.getMessage(), e);
        }
    }
}
