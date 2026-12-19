package hoop.ballshow.pose.client.stgcn;

import hoop.ballshow.pose.vo.stgcn.PoseStgcnAnalyzeVO;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestTemplate;

import java.lang.reflect.Field;
import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PoseStgcnApiClientTest
{
    @Mock
    private RestTemplate restTemplate;

    @Test
    void analyzeImage_shouldReturnMockResultWhenMockModeEnabled() throws Exception
    {
        PoseStgcnApiClient client = new PoseStgcnApiClient();
        setField(client, "mockMode", true);

        PoseStgcnAnalyzeVO result = client.analyzeImage(new byte[] {1, 2, 3});

        assertEquals("defend", result.getActionType());
        assertEquals("stgcn_mock", result.getMethod());
    }

    @Test
    void analyzeImage_shouldCallStgcnImageEndpointWhenMockDisabled() throws Exception
    {
        PoseStgcnApiClient client = new PoseStgcnApiClient();
        String responseBody = "{"
            + "\"action_type\":\"shoot\","
            + "\"action_label\":\"shoot\","
            + "\"confidence\":0.8123,"
            + "\"ntu_class_name\":\"shooting\","
            + "\"ntu_confidence\":0.7123,"
            + "\"method\":\"stgcn_ntu_pretrained\","
            + "\"top5_ntu\":[[\"shooting\",0.8123]],"
            + "\"playback_frames\":[{\"frame_index\":0,\"timestamp_sec\":0.0,\"keypoints\":[]}],"
            + "\"cost_ms\":320"
            + "}";

        setField(client, "mockMode", false);
        setField(client, "poseApiUrl", "http://localhost:8000/pose");
        setField(client, "restTemplate", restTemplate);
        when(restTemplate.exchange(
            eq("http://localhost:8000/pose/analyze/stgcn"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        )).thenReturn(ResponseEntity.ok(responseBody));

        PoseStgcnAnalyzeVO result = client.analyzeImage(new byte[] {1, 2, 3});

        assertEquals("shoot", result.getActionType());
        assertEquals("shooting", result.getNtuClassName());
        assertEquals(new BigDecimal("0.8123"), result.getConfidence());
        assertEquals(1, result.getTop5Ntu().size());
    }

    @Test
    void analyzeVideo_shouldUseDedicatedVideoRestTemplateWhenMockDisabled() throws Exception
    {
        PoseStgcnApiClient client = new PoseStgcnApiClient();
        RestTemplate videoRestTemplate = mock(RestTemplate.class);
        String responseBody = "{"
            + "\"action_type\":\"shoot\","
            + "\"action_label\":\"shoot\","
            + "\"confidence\":0.864,"
            + "\"ntu_class_name\":\"shooting\","
            + "\"ntu_confidence\":0.781,"
            + "\"method\":\"stgcn_ntu_pretrained\","
            + "\"top5_ntu\":[[\"shooting\",0.864]],"
            + "\"playback_frames\":[{\"frame_index\":0,\"timestamp_sec\":0.0,\"keypoints\":[]}],"
            + "\"total_frames\":42,"
            + "\"video_duration\":1.4,"
            + "\"cost_ms\":1680"
            + "}";

        setField(client, "mockMode", false);
        setField(client, "poseApiUrl", "http://localhost:8000/pose");
        setField(client, "restTemplate", restTemplate);
        setField(client, "poseVideoRestTemplate", videoRestTemplate);
        when(videoRestTemplate.exchange(
            eq("http://localhost:8000/pose/analyze/stgcn/video"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        )).thenReturn(ResponseEntity.ok(responseBody));

        PoseStgcnAnalyzeVO result = client.analyzeVideo(new byte[] {9, 8, 7});

        assertEquals(Integer.valueOf(42), result.getTotalFrames());
        assertEquals(new BigDecimal("1.4"), result.getVideoDuration());
        verify(videoRestTemplate).exchange(
            eq("http://localhost:8000/pose/analyze/stgcn/video"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        );
        verifyNoInteractions(restTemplate);
    }

    @Test
    void analyzeVideo_shouldRetainVideoJudgeFieldsWhenAlgorithmServiceProvidesThem() throws Exception
    {
        PoseStgcnApiClient client = new PoseStgcnApiClient();
        RestTemplate videoRestTemplate = mock(RestTemplate.class);
        String responseBody = "{"
            + "\"action_type\":\"shoot\","
            + "\"action_label\":\"挥手\","
            + "\"confidence\":0.164,"
            + "\"method\":\"stgcn_ntu_pretrained\","
            + "\"action_candidates\":[{\"action_type\":\"layup\",\"action_label\":\"上篮\",\"score\":84.6,\"source\":\"pose+ball+rim\",\"reasons\":[\"近框终结窗口 72%\"]}],"
            + "\"joint_evidence\":{\"detector_enabled\":true,\"pose_action\":\"shoot\",\"pose_score\":81.2,\"final_action\":\"layup\",\"final_label\":\"上篮\",\"summary\":\"联合判别主标签\",\"key_notes\":[\"近框终结窗口 72%\"]},"
            + "\"playback_frames\":[{\"frame_index\":0,\"timestamp_sec\":0.0,\"keypoints\":[]}],"
            + "\"cost_ms\":1680"
            + "}";

        setField(client, "mockMode", false);
        setField(client, "poseApiUrl", "http://localhost:8000/pose");
        setField(client, "restTemplate", restTemplate);
        setField(client, "poseVideoRestTemplate", videoRestTemplate);
        when(videoRestTemplate.exchange(
            eq("http://localhost:8000/pose/analyze/stgcn/video"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        )).thenReturn(ResponseEntity.ok(responseBody));

        PoseStgcnAnalyzeVO result = client.analyzeVideo(new byte[] {9, 8, 7});

        assertNotNull(result.getJointEvidence());
        assertEquals("layup", result.getJointEvidence().getFinalAction());
        assertEquals("上篮", result.getJointEvidence().getFinalLabel());
        assertEquals(1, result.getActionCandidates().size());
        assertEquals("layup", result.getActionCandidates().get(0).getActionType());
        assertEquals("上篮", result.getActionCandidates().get(0).getActionLabel());
        assertEquals(new BigDecimal("84.6"), result.getActionCandidates().get(0).getScore());
    }

    private void setField(Object target, String fieldName, Object value) throws Exception
    {
        Field field = PoseStgcnApiClient.class.getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }
}
