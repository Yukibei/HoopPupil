package hoop.ballshow.pose.service;

import hoop.ballshow.pose.domain.BballPoseTask;
import hoop.ballshow.pose.vo.EnhancedAnalyzeVO;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.PoseMatchVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * 姿态分析任务Service接口
 *
 * @author ballshow
 * @date 2026-03-10
 */
public interface IBballPoseTaskService
{
    /**
     * 提交动作分析任务
     */
    Long submitAnalyzeTask(MultipartFile file);

    /**
     * 提交姿态匹配任务
     */
    Long submitMatchTask(MultipartFile file);

    /**
     * 提交增强版分析任务（含技术/安全评分、LLM建议）
     */
    Long submitEnhancedTask(MultipartFile file);

    /**
     * 提交视频分析任务（关键帧提取+综合分析）
     */
    Long submitVideoTask(MultipartFile file);

    /**
     * 同步执行动作分析并返回结果
     */
    PoseAnalyzeVO analyzeAndReturn(MultipartFile file);

    /**
     * 同步执行姿态匹配并返回结果
     */
    PoseMatchVO matchAndReturn(MultipartFile file);

    /**
     * 同步执行增强分析并返回结果
     */
    EnhancedAnalyzeVO enhancedAndReturn(MultipartFile file);

    /**
     * 同步执行视频分析并返回结果
     */
    VideoAnalyzeVO videoAndReturn(MultipartFile file);

    /**
     * 查询任务结果
     */
    BballPoseTask getTaskById(Long taskId);

    /**
     * 查询分析结果VO
     */
    PoseAnalyzeVO getAnalyzeResult(Long taskId);

    /**
     * 查询匹配结果VO
     */
    PoseMatchVO getMatchResult(Long taskId);

    /**
     * 查询增强分析结果VO
     */
    EnhancedAnalyzeVO getEnhancedResult(Long taskId);

    /**
     * 查询视频分析结果VO
     */
    VideoAnalyzeVO getVideoResult(Long taskId);

    /**
     * 查询当前用户的历史任务列表
     */
    List<BballPoseTask> listHistory(BballPoseTask query);

    /**
     * 批量逻辑删除任务
     */
    int deleteTaskByIds(Long[] taskIds);
}
