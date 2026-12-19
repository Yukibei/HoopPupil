package hoop.ballshow.pose.client;

import hoop.ballshow.pose.client.mock.PoseMockDataBuilder;
import hoop.ballshow.pose.vo.EnhancedAnalyzeVO;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.PoseDynamicsVO;
import hoop.ballshow.pose.vo.PoseShootingAnalyzeVO;
import hoop.ballshow.pose.vo.PoseShootingProfileRequest;
import hoop.ballshow.pose.vo.PoseShootingProfileVO;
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
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PoseApiClientConfigurationTest
{
    @Mock
    private RestTemplate restTemplate;

    @Mock
    private PoseMockDataBuilder mockDataBuilder;

    @Test
    void analyzeAction_shouldReturnMockResultWhenPoseMockEnabled() throws Exception
    {
        PoseApiClient client = new PoseApiClient();
        PoseAnalyzeVO expected = new PoseAnalyzeVO();
        expected.setActionType("shoot");

        setField(client, "mockMode", true);
        setField(client, "restTemplate", restTemplate);
        setField(client, "mockDataBuilder", mockDataBuilder);
        when(mockDataBuilder.buildAnalyzeResult()).thenReturn(expected);

        PoseAnalyzeVO result = client.analyzeAction(new byte[] {1, 2, 3});

        assertSame(expected, result);
        verifyNoInteractions(restTemplate);
    }

    @Test
    void analyzeAction_shouldCallPoseAnalyzeEndpointWhenMockDisabled() throws Exception
    {
        PoseApiClient client = new PoseApiClient();
        String responseBody = "{"
            + "\"action_type\":\"shoot\","
            + "\"action_label\":\"shoot\","
            + "\"action_score\":91.5,"
            + "\"cost_ms\":128,"
            + "\"keypoints\":[]"
            + "}";

        setField(client, "mockMode", false);
        setField(client, "poseApiUrl", "http://localhost:8000/pose");
        setField(client, "restTemplate", restTemplate);
        setField(client, "mockDataBuilder", mockDataBuilder);
        when(restTemplate.exchange(
            eq("http://localhost:8000/pose/analyze"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        )).thenReturn(ResponseEntity.ok(responseBody));

        PoseAnalyzeVO result = client.analyzeAction(new byte[] {1, 2, 3});

        assertEquals("shoot", result.getActionType());
        assertEquals("shoot", result.getActionLabel());
        assertEquals(new BigDecimal("91.5"), result.getActionScore());
    }

    @Test
    void analyzeAction_shouldUseDedicatedImageRestTemplateWhenMockDisabled() throws Exception
    {
        PoseApiClient client = new PoseApiClient();
        RestTemplate imageRestTemplate = mock(RestTemplate.class);
        String responseBody = "{"
            + "\"action_type\":\"shoot\","
            + "\"action_label\":\"shoot\","
            + "\"action_score\":91.5,"
            + "\"cost_ms\":128,"
            + "\"keypoints\":[]"
            + "}";

        setField(client, "mockMode", false);
        setField(client, "poseApiUrl", "http://localhost:8000/pose");
        setField(client, "restTemplate", restTemplate);
        setField(client, "poseImageRestTemplate", imageRestTemplate);
        when(imageRestTemplate.exchange(
            eq("http://localhost:8000/pose/analyze"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        )).thenReturn(ResponseEntity.ok(responseBody));

        client.analyzeAction(new byte[] {1, 2, 3});

        verify(imageRestTemplate).exchange(
            eq("http://localhost:8000/pose/analyze"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        );
        verifyNoInteractions(restTemplate);
    }

    @Test
    void analyzeEnhanced_shouldUseDedicatedImageRestTemplateWhenMockDisabled() throws Exception
    {
        PoseApiClient client = new PoseApiClient();
        RestTemplate imageRestTemplate = mock(RestTemplate.class);
        String responseBody = "{"
            + "\"action_type\":\"shoot\","
            + "\"action_label\":\"shoot\","
            + "\"action_score\":86.5,"
            + "\"tech_score\":88.0,"
            + "\"safety_score\":82.0,"
            + "\"final_score\":85.0,"
            + "\"keypoints\":[],"
            + "\"cost_ms\":1520"
            + "}";

        setField(client, "mockMode", false);
        setField(client, "poseApiUrl", "http://localhost:8000/pose");
        setField(client, "restTemplate", restTemplate);
        setField(client, "poseImageRestTemplate", imageRestTemplate);
        when(imageRestTemplate.exchange(
            eq("http://localhost:8000/pose/analyze/enhanced"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        )).thenReturn(ResponseEntity.ok(responseBody));

        EnhancedAnalyzeVO result = client.analyzeEnhanced(new byte[] {3, 2, 1});

        assertEquals(new BigDecimal("85.0"), result.getFinalScore());
        verify(imageRestTemplate).exchange(
            eq("http://localhost:8000/pose/analyze/enhanced"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        );
        verifyNoInteractions(restTemplate);
    }

    @Test
    void analyzeVideo_shouldUseDedicatedVideoRestTemplateWhenMockDisabled() throws Exception
    {
        PoseApiClient client = new PoseApiClient();
        RestTemplate videoRestTemplate = mock(RestTemplate.class);
        String responseBody = "{"
            + "\"action_type\":\"layup\","
            + "\"action_label\":\"layup\","
            + "\"action_score\":95.2,"
            + "\"cost_ms\":189212,"
            + "\"frames\":[]"
            + "}";

        setField(client, "mockMode", false);
        setField(client, "poseApiUrl", "http://localhost:8000/pose");
        setField(client, "restTemplate", restTemplate);
        setField(client, "poseVideoRestTemplate", videoRestTemplate);
        when(videoRestTemplate.exchange(
            eq("http://localhost:8000/pose/analyze/video"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        )).thenReturn(ResponseEntity.ok(responseBody));

        client.analyzeVideo(new byte[] {9, 8, 7});

        verify(videoRestTemplate).exchange(
            eq("http://localhost:8000/pose/analyze/video"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        );
        verifyNoInteractions(restTemplate);
    }

    @Test
    void analyzeDynamics_shouldUseDedicatedVideoRestTemplateWhenMockDisabled() throws Exception
    {
        PoseApiClient client = new PoseApiClient();
        RestTemplate videoRestTemplate = mock(RestTemplate.class);
        String responseBody = "{"
            + "\"dynamics\":{\"joint_angles\":{\"right_elbow\":[88.0]},\"timestamps\":[0.0],\"fps\":25.0,\"total_frames\":12},"
            + "\"velocity\":{\"velocities\":{\"right_wrist\":[0.12]},\"peak_velocity_joint\":\"right_wrist\",\"peak_velocity_value\":0.12,\"peak_acceleration_joint\":\"right_elbow\",\"peak_acceleration_value\":0.44},"
            + "\"cost_ms\":1280"
            + "}";

        setField(client, "mockMode", false);
        setField(client, "poseApiUrl", "http://localhost:8000/pose");
        setField(client, "restTemplate", restTemplate);
        setField(client, "poseVideoRestTemplate", videoRestTemplate);
        when(videoRestTemplate.exchange(
            eq("http://localhost:8000/pose/dynamics"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        )).thenReturn(ResponseEntity.ok(responseBody));

        PoseDynamicsVO result = client.analyzeDynamics(new byte[] {4, 5, 6});

        assertEquals("right_wrist", result.getVelocity().getPeakVelocityJoint());
        verify(videoRestTemplate).exchange(
            eq("http://localhost:8000/pose/dynamics"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        );
        verifyNoInteractions(restTemplate);
    }

    @Test
    void analyzeShooting_shouldUseDedicatedVideoRestTemplateWhenMockDisabled() throws Exception
    {
        PoseApiClient client = new PoseApiClient();
        RestTemplate videoRestTemplate = mock(RestTemplate.class);
        String responseBody = "{"
            + "\"template_name\":\"standard_jump_shot\","
            + "\"overall_similarity\":84.5,"
            + "\"joint_similarities\":{\"right_elbow\":86.0},"
            + "\"joint_deviations\":{\"right_elbow\":12.5},"
            + "\"key_frames\":[{\"frame_index\":8,\"timestamp\":0.32,\"stage_name\":\"release\",\"joint_angles\":{\"right_elbow\":92.0}}],"
            + "\"feedback\":[\"保持肘部抬起\"],"
            + "\"cost_ms\":1520"
            + "}";

        setField(client, "mockMode", false);
        setField(client, "poseApiUrl", "http://localhost:8000/pose");
        setField(client, "restTemplate", restTemplate);
        setField(client, "poseVideoRestTemplate", videoRestTemplate);
        when(videoRestTemplate.exchange(
            eq("http://localhost:8000/pose/shooting/analyze"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        )).thenReturn(ResponseEntity.ok(responseBody));

        PoseShootingAnalyzeVO result = client.analyzeShooting(new byte[] {7, 8, 9}, "standard_jump_shot");

        assertEquals("standard_jump_shot", result.getTemplateName());
        verify(videoRestTemplate).exchange(
            eq("http://localhost:8000/pose/shooting/analyze"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        );
        verifyNoInteractions(restTemplate);
    }

    @Test
    void buildShootingProfile_shouldUseJsonEndpointWhenMockDisabled() throws Exception
    {
        PoseApiClient client = new PoseApiClient();
        String responseBody = "{"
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
            + "}";

        setField(client, "mockMode", false);
        setField(client, "poseApiUrl", "http://localhost:8000/pose");
        setField(client, "restTemplate", restTemplate);
        setField(client, "mockDataBuilder", mockDataBuilder);
        when(restTemplate.exchange(
            eq("http://localhost:8000/pose/shooting/profile"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        )).thenReturn(ResponseEntity.ok(responseBody));

        PoseShootingProfileRequest request = new PoseShootingProfileRequest();
        request.setRecords(Collections.emptyList());
        PoseShootingProfileVO result = client.buildShootingProfile(request);

        assertEquals("right_wrist", result.getStrongestJoint());
        verify(restTemplate).exchange(
            eq("http://localhost:8000/pose/shooting/profile"),
            eq(HttpMethod.POST),
            any(HttpEntity.class),
            eq(String.class)
        );
    }

    private void setField(Object target, String fieldName, Object value) throws Exception
    {
        Field field = PoseApiClient.class.getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }
}
