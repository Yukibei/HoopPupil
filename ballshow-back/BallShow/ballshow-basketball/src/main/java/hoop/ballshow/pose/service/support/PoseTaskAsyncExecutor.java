package hoop.ballshow.pose.service.support;

import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.pose.client.PoseApiClient;
import hoop.ballshow.pose.domain.BballPoseTask;
import hoop.ballshow.pose.mapper.BballPoseTaskMapper;
import hoop.ballshow.pose.vo.EnhancedAnalyzeVO;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.PoseMatchVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;

@Service
public class PoseTaskAsyncExecutor
{
    private static final Logger log = LoggerFactory.getLogger(PoseTaskAsyncExecutor.class);

    @Resource
    private BballPoseTaskMapper poseTaskMapper;

    @Resource
    private PoseApiClient poseApiClient;

    @Async("reidTaskExecutor")
    public void executeImageTask(Long taskId, byte[] imageBytes, String taskType)
    {
        BballPoseTask update = new BballPoseTask();
        update.setTaskId(taskId);

        try
        {
            if ("analyze".equals(taskType))
            {
                PoseAnalyzeVO result = poseApiClient.analyzeAction(imageBytes);
                PoseTaskResultSupport.fillAnalyzeFields(update, result);
            }
            else if ("match".equals(taskType))
            {
                PoseMatchVO result = poseApiClient.matchStar(imageBytes);
                PoseTaskResultSupport.fillMatchFields(update, result);
            }
            else if ("enhanced".equals(taskType))
            {
                EnhancedAnalyzeVO result = poseApiClient.analyzeEnhanced(imageBytes);
                PoseTaskResultSupport.fillEnhancedFields(update, result);
            }
            else
            {
                throw new IllegalArgumentException("不支持的姿态任务类型: " + taskType);
            }

            update.setStatus("1");
            update.setUpdateTime(DateUtils.getNowDate());
            log.info("姿态任务[{}]类型[{}]执行成功", taskId, taskType);
        }
        catch (Exception e)
        {
            update.setStatus("2");
            update.setErrorMsg(e.getMessage());
            update.setUpdateTime(DateUtils.getNowDate());
            log.error("姿态任务[{}]执行失败: {}", taskId, e.getMessage(), e);
        }

        poseTaskMapper.updateBballPoseTask(update);
    }

    @Async("reidTaskExecutor")
    public void executeVideoTask(Long taskId, byte[] videoBytes, String sourceFileName)
    {
        BballPoseTask update = new BballPoseTask();
        update.setTaskId(taskId);

        try
        {
            VideoAnalyzeVO result = poseApiClient.analyzeVideo(videoBytes);
            PoseTaskResultSupport.backfillVideoSourceFileName(result, sourceFileName);
            PoseTaskResultSupport.fillVideoFields(update, result);

            update.setStatus("1");
            update.setUpdateTime(DateUtils.getNowDate());
            log.info("视频分析任务[{}]执行成功, 时长={}s", taskId, result.getVideoDuration());
        }
        catch (Exception e)
        {
            update.setStatus("2");
            update.setErrorMsg(e.getMessage());
            update.setUpdateTime(DateUtils.getNowDate());
            log.error("视频分析任务[{}]执行失败: {}", taskId, e.getMessage(), e);
        }

        poseTaskMapper.updateBballPoseTask(update);
    }
}
