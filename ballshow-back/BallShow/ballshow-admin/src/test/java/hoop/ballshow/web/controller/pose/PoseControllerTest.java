package hoop.ballshow.web.controller.pose;

import com.fasterxml.jackson.databind.ObjectMapper;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.pose.service.IBballPoseTaskService;
import hoop.ballshow.pose.vo.PoseShootingProfileRequest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.multipart.MultipartFile;

import java.lang.reflect.Method;
import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PoseControllerTest
{
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Mock
    private IBballPoseTaskService poseTaskService;

    @InjectMocks
    private PoseController controller;

    @Test
    void shouldExposeDynamicsEndpoint() throws Exception
    {
        Method method = PoseController.class.getDeclaredMethod("analyzeDynamics", MultipartFile.class);

        PostMapping mapping = method.getAnnotation(PostMapping.class);
        assertNotNull(mapping);
        assertArrayEquals(new String[]{"/dynamics"}, mapping.value());
    }

    @Test
    void shouldExposeStgcnImageAnalyzeEndpoint() throws Exception
    {
        Method method = PoseController.class.getDeclaredMethod("analyzeStgcn", MultipartFile.class);

        PostMapping mapping = method.getAnnotation(PostMapping.class);
        assertNotNull(mapping);
        assertArrayEquals(new String[]{"/analyze/stgcn"}, mapping.value());
    }

    @Test
    void shouldExposeStgcnVideoAnalyzeEndpoint() throws Exception
    {
        Method method = PoseController.class.getDeclaredMethod("analyzeStgcnVideo", MultipartFile.class);

        PostMapping mapping = method.getAnnotation(PostMapping.class);
        assertNotNull(mapping);
        assertArrayEquals(new String[]{"/analyze/stgcn/video"}, mapping.value());
    }

    @Test
    void shouldExposeShootingAnalyzeEndpoint() throws Exception
    {
        Method method = PoseController.class.getDeclaredMethod(
            "analyzeShooting",
            MultipartFile.class,
            String.class
        );

        PostMapping mapping = method.getAnnotation(PostMapping.class);
        assertNotNull(mapping);
        assertArrayEquals(new String[]{"/shooting/analyze"}, mapping.value());
    }

    @Test
    void shouldExposeShootingProfileEndpoint() throws Exception
    {
        Method method = PoseController.class.getDeclaredMethod("shootingProfile", PoseShootingProfileRequest.class);

        PostMapping mapping = method.getAnnotation(PostMapping.class);
        assertNotNull(mapping);
        assertArrayEquals(new String[]{"/shooting/profile"}, mapping.value());
    }

    @Test
    void shouldBindSnakeCaseShootingProfileRequest() throws Exception
    {
        String json = "{"
            + "\"records\":[{"
            + "\"template_name\":\"standard_jump_shot\","
            + "\"overall_similarity\":88.5,"
            + "\"joint_similarities\":{\"right_elbow\":86.0},"
            + "\"joint_deviations\":{\"right_elbow\":12.5},"
            + "\"key_frames_user\":[{\"frame_index\":8,\"timestamp\":0.32,\"stage_name\":\"release\",\"joint_angles\":{\"right_elbow\":92.0}}],"
            + "\"feedback\":[\"release higher\"]"
            + "}]"
            + "}";

        PoseShootingProfileRequest body = objectMapper.readValue(json, PoseShootingProfileRequest.class);

        assertNotNull(body);
        assertNotNull(body.getRecords());
        assertEquals(1, body.getRecords().size());
        PoseShootingProfileRequest.RecordItem record = body.getRecords().get(0);
        assertEquals("standard_jump_shot", record.getTemplateName());
        assertEquals("88.5", record.getOverallSimilarity().toPlainString());
        assertEquals("86.0", record.getJointSimilarities().get("right_elbow").toPlainString());
        assertEquals("12.5", record.getJointDeviations().get("right_elbow").toPlainString());
        assertEquals(1, record.getKeyFrames().size());
        assertEquals(Integer.valueOf(8), record.getKeyFrames().get(0).getFrameIndex());
        assertEquals("release", record.getKeyFrames().get(0).getStageName());
        assertEquals(Arrays.asList("release higher"), record.getFeedback());
    }

    @Test
    void analyzeShouldSubmitAsyncTaskInsteadOfReturningDirectResult()
    {
        MultipartFile image = mockValidImage();
        when(poseTaskService.submitAnalyzeTask(image)).thenReturn(101L);

        AjaxResult result = controller.analyze(image);

        assertEquals(101L, result.get(AjaxResult.DATA_TAG));
        verify(poseTaskService).submitAnalyzeTask(image);
        verify(poseTaskService, never()).analyzeAndReturn(image);
    }

    @Test
    void analyzeEnhancedShouldSubmitAsyncTaskInsteadOfReturningDirectResult()
    {
        MultipartFile image = mockValidImage();
        when(poseTaskService.submitEnhancedTask(image)).thenReturn(202L);

        AjaxResult result = controller.analyzeEnhanced(image);

        assertEquals(202L, result.get(AjaxResult.DATA_TAG));
        verify(poseTaskService).submitEnhancedTask(image);
        verify(poseTaskService, never()).enhancedAndReturn(image);
    }

    @Test
    void analyzeVideoShouldSubmitAsyncTaskInsteadOfReturningDirectResult()
    {
        MultipartFile video = mockValidVideo();
        when(poseTaskService.submitVideoTask(video)).thenReturn(303L);

        AjaxResult result = controller.analyzeVideo(video);

        assertEquals(303L, result.get(AjaxResult.DATA_TAG));
        verify(poseTaskService).submitVideoTask(video);
        verify(poseTaskService, never()).videoAndReturn(video);
    }

    private MultipartFile mockValidImage()
    {
        MultipartFile image = mock(MultipartFile.class);
        when(image.isEmpty()).thenReturn(false);
        when(image.getOriginalFilename()).thenReturn("layup.png");
        when(image.getSize()).thenReturn(1024L);
        return image;
    }

    private MultipartFile mockValidVideo()
    {
        MultipartFile video = mock(MultipartFile.class);
        when(video.isEmpty()).thenReturn(false);
        when(video.getOriginalFilename()).thenReturn("layup.mp4");
        when(video.getSize()).thenReturn(2048L);
        return video;
    }
}
