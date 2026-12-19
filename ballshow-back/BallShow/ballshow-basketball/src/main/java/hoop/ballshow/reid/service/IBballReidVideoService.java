package hoop.ballshow.reid.service;

import hoop.ballshow.reid.domain.BballReidVideoTask;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

/**
 * 视频流ReID检索Service接口
 *
 * @author ballshow
 * @date 2026-03-09
 */
public interface IBballReidVideoService
{
    /**
     * 提交视频检索任务
     *
     * @param file          视频文件
     * @param frameInterval 抽帧间隔
     * @return 任务ID
     */
    Long submitVideoTask(MultipartFile file, Integer frameInterval);

    /**
     * 查询任务状态及进度
     *
     * @param taskId 任务ID
     * @return 任务信息（含进度百分比）
     */
    BballReidVideoTask getTaskStatus(Long taskId);

    BballReidVideoTask getTaskStatus(Long taskId, Long userId);

    /**
     * 查询当前用户的视频检索历史
     *
     * @param query 查询条件
     * @return 任务列表
     */
    List<BballReidVideoTask> getTaskHistory(BballReidVideoTask query);

    /**
     * 获取时间线结果
     *
     * @param taskId 任务ID
     * @return 包含 segments 和 allResults 的 Map
     */
    Map<String, Object> getTimeline(Long taskId);

    /**
     * 批量删除视频检索任务
     *
     * @param taskIds 任务ID数组
     * @return 影响行数
     */
    int deleteVideoTaskByIds(Long[] taskIds);
}
