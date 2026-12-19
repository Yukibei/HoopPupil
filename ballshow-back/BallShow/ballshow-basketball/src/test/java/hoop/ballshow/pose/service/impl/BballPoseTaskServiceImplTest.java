package hoop.ballshow.pose.service.impl;

import hoop.ballshow.common.config.RuoYiConfig;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.pose.client.PoseApiClient;
import hoop.ballshow.pose.domain.BballPoseTask;
import hoop.ballshow.pose.mapper.BballPoseTaskMapper;
import hoop.ballshow.pose.service.support.PoseTaskAsyncExecutor;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.file.Path;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class BballPoseTaskServiceImplTest
{
    @TempDir
    Path tempDir;

    @Mock
    private BballPoseTaskMapper poseTaskMapper;

    @Mock
    private PoseApiClient poseApiClient;

    @Mock
    private PoseTaskAsyncExecutor poseTaskAsyncExecutor;

    @InjectMocks
    private BballPoseTaskServiceImpl service;

    @BeforeEach
    void setUp()
    {
        new RuoYiConfig().setProfile(tempDir.toString());
        ReflectionTestUtils.setField(service, "uploadPath", tempDir.toString());

        SysUser user = new SysUser();
        user.setUserId(7L);
        user.setUserName("tester");
        LoginUser loginUser = new LoginUser(7L, 1L, user, Collections.emptySet());
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(loginUser, null, Collections.emptyList())
        );
    }

    @AfterEach
    void tearDown()
    {
        SecurityContextHolder.clearContext();
    }

    @Test
    void submitAnalyzeTaskShouldPersistTaskAndDispatchAsyncWorker()
    {
        MockMultipartFile image = new MockMultipartFile("image", "layup.png", "image/png", "image-bytes".getBytes());
        doAnswer(invocation -> {
            BballPoseTask task = invocation.getArgument(0);
            task.setTaskId(101L);
            return 1;
        }).when(poseTaskMapper).insertBballPoseTask(any(BballPoseTask.class));

        Long taskId = service.submitAnalyzeTask(image);

        ArgumentCaptor<BballPoseTask> taskCaptor = ArgumentCaptor.forClass(BballPoseTask.class);
        ArgumentCaptor<byte[]> bytesCaptor = ArgumentCaptor.forClass(byte[].class);

        assertEquals(101L, taskId);
        verify(poseTaskMapper).insertBballPoseTask(taskCaptor.capture());
        verify(poseTaskAsyncExecutor).executeImageTask(eq(101L), bytesCaptor.capture(), eq("analyze"));
        verifyNoInteractions(poseApiClient);

        BballPoseTask insertedTask = taskCaptor.getValue();
        assertEquals("analyze", insertedTask.getTaskType());
        assertEquals("0", insertedTask.getStatus());
        assertTrue(insertedTask.getImageUrl().contains("/pose/analyze/"));
        assertEquals("image-bytes", new String(bytesCaptor.getValue()));
    }

    @Test
    void submitVideoTaskShouldPersistTaskAndDispatchAsyncWorker()
    {
        MockMultipartFile video = new MockMultipartFile("video", "layup.mp4", "video/mp4", "video-bytes".getBytes());
        doAnswer(invocation -> {
            BballPoseTask task = invocation.getArgument(0);
            task.setTaskId(202L);
            return 1;
        }).when(poseTaskMapper).insertBballPoseTask(any(BballPoseTask.class));

        Long taskId = service.submitVideoTask(video);

        ArgumentCaptor<BballPoseTask> taskCaptor = ArgumentCaptor.forClass(BballPoseTask.class);
        ArgumentCaptor<byte[]> bytesCaptor = ArgumentCaptor.forClass(byte[].class);

        assertEquals(202L, taskId);
        verify(poseTaskMapper).insertBballPoseTask(taskCaptor.capture());
        verify(poseTaskAsyncExecutor).executeVideoTask(eq(202L), bytesCaptor.capture(), eq("layup.mp4"));
        verifyNoInteractions(poseApiClient);

        BballPoseTask insertedTask = taskCaptor.getValue();
        assertEquals("video", insertedTask.getTaskType());
        assertEquals("0", insertedTask.getStatus());
        assertTrue(insertedTask.getVideoUrl().contains("/pose/video/"));
        assertEquals("video-bytes", new String(bytesCaptor.getValue()));
    }
}
