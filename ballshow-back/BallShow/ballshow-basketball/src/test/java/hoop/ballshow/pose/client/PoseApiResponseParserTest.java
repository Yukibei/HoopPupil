package hoop.ballshow.pose.client;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.pose.client.parser.PoseApiResponseParser;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.PoseDynamicsVO;
import hoop.ballshow.pose.vo.PoseMatchVO;
import hoop.ballshow.pose.vo.PoseShootingAnalyzeVO;
import hoop.ballshow.pose.vo.PoseShootingProfileVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PoseApiResponseParserTest
{
    @Test
    void parseKeypointsArray_shouldMapKeypointFields()
    {
        PoseApiResponseParser parser = new PoseApiResponseParser();

        List<PoseAnalyzeVO.KeypointItem> keypoints = parser.parseKeypointsArray(JSON.parseArray(
            "[{\"name\":\"nose\",\"x\":12.5,\"y\":34.5,\"confidence\":0.98}]"
        ));

        assertEquals(1, keypoints.size());
        assertEquals("nose", keypoints.get(0).getName());
        assertEquals(12.5D, keypoints.get(0).getX());
        assertEquals(34.5D, keypoints.get(0).getY());
        assertEquals(0.98D, keypoints.get(0).getConfidence());
    }

    @Test
    void parseVideoResponse_shouldRetainAdvancedFeaturesAndSourceFileName()
    {
        PoseApiResponseParser parser = new PoseApiResponseParser();

        VideoAnalyzeVO result = parser.parseVideoResponse(
            "{"
                + "\"action_type\":\"shoot\","
                + "\"action_label\":\"投篮\","
                + "\"advanced_features\":{"
                + "\"trajectory_curvature\":{\"available\":true,\"level\":\"high\",\"score\":0.72},"
                + "\"rim_distance_series\":{\"available\":true,\"trend\":\"approaching\",\"min_distance\":0.18},"
                + "\"landing_direction\":{\"available\":true,\"direction\":\"left\"}"
                + "},"
                + "\"source_file_name\":\"simple2.mp4\""
                + "}"
        );

        String serialized = JSON.toJSONString(result);
        assertTrue(serialized.contains("advancedFeatures"), "advanced_features should be retained on VideoAnalyzeVO");
        assertTrue(serialized.contains("sourceFileName"), "source_file_name should be retained on VideoAnalyzeVO");
        assertTrue(serialized.contains("simple2.mp4"), "source file name should survive parser conversion");
        assertTrue(serialized.contains("trajectory_curvature"), "advanced features payload should preserve nested keys");
    }

    @Test
    void parseDynamicsResponse_shouldRetainDynamicsAndVelocityPayload()
    {
        PoseApiResponseParser parser = new PoseApiResponseParser();

        PoseDynamicsVO result = parser.parseDynamicsResponse(
            "{"
                + "\"dynamics\":{"
                + "\"joint_angles\":{\"right_elbow\":[88.0,96.0]},"
                + "\"timestamps\":[0.0,0.2],"
                + "\"fps\":25.0,"
                + "\"total_frames\":12"
                + "},"
                + "\"velocity\":{"
                + "\"velocities\":{\"right_wrist\":[0.12,0.26]},"
                + "\"peak_velocity_joint\":\"right_wrist\","
                + "\"peak_velocity_value\":0.26,"
                + "\"peak_acceleration_joint\":\"right_elbow\","
                + "\"peak_acceleration_value\":0.44"
                + "},"
                + "\"cost_ms\":1280"
                + "}"
        );

        assertEquals("right_wrist", result.getVelocity().getPeakVelocityJoint());
        assertEquals("right_elbow", result.getVelocity().getPeakAccelerationJoint());
        assertEquals(2, result.getDynamics().getJointAngles().get("right_elbow").size());
        assertEquals(12, result.getDynamics().getTotalFrames());
    }

    @Test
    void parseMatchResponse_shouldNormalizeSimilarityAndRetainTemplateImage()
    {
        PoseApiResponseParser parser = new PoseApiResponseParser();

        String body = "{"
            + "\"action_type\":\"shoot\","
            + "\"cost_ms\":88,"
            + "\"top_matches\":["
            + "{\"rank\":1,\"star_name\":\"Stephen Curry\",\"similarity\":0.8456,\"template_img\":\"/templates/curry.png\"},"
            + "{\"rank\":2,\"star_name\":\"Klay Thompson\",\"overall_similarity\":84.5,\"template_img\":\"\"}"
            + "]"
            + "}";

        PoseMatchVO result = parser.parseMatchResponse(body, (templateImg, starName, actionType) -> {
            if (templateImg != null && !templateImg.isEmpty())
            {
                return templateImg;
            }
            return "/fallback/" + starName.replace(" ", "_") + ".png";
        });

        assertEquals("shoot", result.getActionType());
        assertEquals(88, result.getCostMs());
        assertEquals(2, result.getTopMatches().size());
        assertEquals(0.8456D, result.getTopMatches().get(0).getSimilarity());
        assertEquals("/templates/curry.png", result.getTopMatches().get(0).getTemplateImg());
        assertEquals(0.845D, result.getTopMatches().get(1).getSimilarity());
        assertEquals("/fallback/Klay_Thompson.png", result.getTopMatches().get(1).getTemplateImg());
    }

    @Test
    void parseMatchResponse_shouldFallbackToZeroWhenSimilarityMissing()
    {
        PoseApiResponseParser parser = new PoseApiResponseParser();

        String body = "{"
            + "\"action_type\":\"shoot\","
            + "\"top_matches\":[{\"rank\":1,\"star_name\":\"Stephen Curry\"}]"
            + "}";

        PoseMatchVO result = parser.parseMatchResponse(body, (templateImg, starName, actionType) -> "");

        assertEquals(1, result.getTopMatches().size());
        assertEquals(0D, result.getTopMatches().get(0).getSimilarity());
    }

    @Test
    void parseShootingResponses_shouldRetainAnalyzeAndProfileFields()
    {
        PoseApiResponseParser parser = new PoseApiResponseParser();

        PoseShootingAnalyzeVO analyze = parser.parseShootingAnalyzeResponse(
            "{"
                + "\"template_name\":\"standard_jump_shot\","
                + "\"overall_similarity\":84.5,"
                + "\"joint_similarities\":{\"right_elbow\":86.0},"
                + "\"joint_deviations\":{\"right_elbow\":12.5},"
                + "\"key_frames\":[{\"frame_index\":8,\"timestamp\":0.32,\"stage_name\":\"release\",\"joint_angles\":{\"right_elbow\":92.0}}],"
                + "\"feedback\":[\"保持肘部抬起\"],"
                + "\"cost_ms\":1520"
                + "}"
        );
        PoseShootingProfileVO profile = parser.parseShootingProfileResponse(
            "{"
                + "\"total_shots\":3,"
                + "\"avg_similarity\":82.1,"
                + "\"consistency_score\":79.8,"
                + "\"joint_avg_deviation\":{\"right_elbow\":10.4},"
                + "\"joint_std_deviation\":{\"right_elbow\":2.1},"
                + "\"joint_avg_similarity\":{\"right_elbow\":84.0},"
                + "\"strongest_joint\":\"right_wrist\","
                + "\"weakest_joint\":\"right_elbow\","
                + "\"suggestions\":[\"出手阶段保持手腕跟随\"],"
                + "\"cost_ms\":220"
                + "}"
        );

        assertEquals("standard_jump_shot", analyze.getTemplateName());
        assertEquals(1, analyze.getKeyFrames().size());
        assertEquals("release", analyze.getKeyFrames().get(0).getStageName());
        assertEquals(3, profile.getTotalShots());
        assertEquals("right_wrist", profile.getStrongestJoint());
        assertEquals("right_elbow", profile.getWeakestJoint());
    }
}
