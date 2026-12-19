package hoop.ballshow.pose.service.support;

import hoop.ballshow.pose.client.PoseApiClient;
import hoop.ballshow.pose.domain.BballPoseTask;
import hoop.ballshow.pose.mapper.BballPoseTaskMapper;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PoseTaskAsyncExecutorTest
{
    @Mock
    private BballPoseTaskMapper poseTaskMapper;

    @Mock
    private PoseApiClient poseApiClient;

    @InjectMocks
    private PoseTaskAsyncExecutor executor;

    @Test
    void executeImageTaskShouldPersistAnalyzeResult()
    {
        byte[] imageBytes = "image-bytes".getBytes();
        PoseAnalyzeVO result = new PoseAnalyzeVO();
        result.setActionType("shoot");
        result.setActionLabel("投篮");
        result.setActionScore(new BigDecimal("88.5"));
        result.setCostMs(1200);
        when(poseApiClient.analyzeAction(imageBytes)).thenReturn(result);

        executor.executeImageTask(101L, imageBytes, "analyze");

        ArgumentCaptor<BballPoseTask> updateCaptor = ArgumentCaptor.forClass(BballPoseTask.class);
        verify(poseTaskMapper).updateBballPoseTask(updateCaptor.capture());

        BballPoseTask update = updateCaptor.getValue();
        assertEquals(101L, update.getTaskId());
        assertEquals("1", update.getStatus());
        assertEquals("shoot", update.getActionType());
        assertEquals("88.5", update.getActionScore().toPlainString());
        assertEquals(Integer.valueOf(1200), update.getCostMs());
        assertTrue(update.getMatchResult().contains("\"actionType\":\"shoot\""));
    }

    @Test
    void executeVideoTaskShouldBackfillSourceFileNameBeforePersisting()
    {
        byte[] videoBytes = "video-bytes".getBytes();
        VideoAnalyzeVO result = new VideoAnalyzeVO();
        result.setActionType("layup");
        result.setActionLabel("上篮");
        result.setFinalScore(new BigDecimal("92.0"));
        result.setTechScore(new BigDecimal("90.0"));
        result.setSafetyScore(new BigDecimal("94.0"));
        result.setCostMs(2600);
        result.setVideoDuration(18);
        when(poseApiClient.analyzeVideo(videoBytes)).thenReturn(result);

        executor.executeVideoTask(202L, videoBytes, "layup.mp4");

        ArgumentCaptor<BballPoseTask> updateCaptor = ArgumentCaptor.forClass(BballPoseTask.class);
        verify(poseTaskMapper).updateBballPoseTask(updateCaptor.capture());

        BballPoseTask update = updateCaptor.getValue();
        assertEquals(202L, update.getTaskId());
        assertEquals("1", update.getStatus());
        assertEquals("layup", update.getActionType());
        assertEquals("92.0", update.getFinalScore().toPlainString());
        assertEquals(Integer.valueOf(18), update.getVideoDuration());
        assertTrue(update.getMatchResult().contains("\"sourceFileName\":\"layup.mp4\""));
    }
}
