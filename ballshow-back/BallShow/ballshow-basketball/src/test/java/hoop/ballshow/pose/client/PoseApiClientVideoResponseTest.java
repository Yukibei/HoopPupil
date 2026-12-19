package hoop.ballshow.pose.client;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Method;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PoseApiClientVideoResponseTest
{
    @Test
    void parseVideoResponseRetainsFrameKeypointsWhenPythonReturnsArray() throws Exception
    {
        PoseApiClient client = new PoseApiClient();
        Method method = PoseApiClient.class.getDeclaredMethod("parseVideoResponse", String.class);
        method.setAccessible(true);

        String responseBody = "{"
            + "\"action_type\":\"shoot\","
            + "\"action_label\":\"投篮\","
            + "\"tech_score\":41.7,"
            + "\"safety_score\":60.0,"
            + "\"final_score\":49.0,"
            + "\"video_duration\":2.5,"
            + "\"total_frames\":32,"
            + "\"cost_ms\":1234,"
            + "\"llm_advice\":\"保持抬肘\","
            + "\"llm_model\":\"mock\","
            + "\"key_frames\":[{"
            + "\"frame_index\":8,"
            + "\"timestamp_sec\":0.267,"
            + "\"keypoints\":["
            + "{\"name\":\"nose\",\"x\":0.5,\"y\":0.1,\"confidence\":0.9},"
            + "{\"name\":\"left_shoulder\",\"x\":0.4,\"y\":0.3,\"confidence\":0.9}"
            + "]"
            + "}]"
            + "}";

        VideoAnalyzeVO result = (VideoAnalyzeVO) method.invoke(client, responseBody);

        assertEquals("shoot", result.getActionType());
        assertEquals(49.0, result.getFinalScore().doubleValue());
        assertNotNull(result.getKeyFrames());
        assertEquals(1, result.getKeyFrames().size());
        assertNotNull(result.getKeyFrames().get(0).getKeypoints());
        assertEquals(2, result.getKeyFrames().get(0).getKeypoints().size());
        assertTrue(
            result.getKeyFrames().get(0).getKeypointsJson() != null
                && result.getKeyFrames().get(0).getKeypointsJson().contains("\"nose\""),
            "keypointsJson should be preserved from the Python keypoints array"
        );
        assertTrue(
            JSON.toJSONString(result.getKeyFrames()).contains("\"keypoints\""),
            "serialized key frames should still contain direct keypoints for frontend rendering"
        );
    }
}
