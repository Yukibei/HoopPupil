package hoop.ballshow.ai.clip.service;

import hoop.ballshow.ai.clip.domain.BballClipTask;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface IBballClipTaskService
{
    /**
     * 快速模式: 上传视频后一次性跑完 detect + scoring + 合成.
     * 内部改造为: analyzeTask + composeTask 串联,行为不变,旧客户端兼容.
     */
    Long createTask(MultipartFile file, String clipType, String configJson);

    /**
     * 工作室模式 - 阶段 1: 仅识别得分事件,不合成视频.
     * 完成后 phase = 'editing',events_json 已就绪供前端编辑.
     *
     * @param file       原始比赛视频
     * @param clipType   剪辑类型(目前仅支持 'trim')
     * @param configJson 可选的初始配置(如 person_filter 等);为 null 时按默认走全员识别
     * @return 任务 ID
     */
    Long analyzeTask(MultipartFile file, String clipType, String configJson);

    /**
     * 工作室模式 - 阶段 2: 用前端编辑后的事件列表合成最终视频.
     * 要求 task.phase = 'editing' 且 cache_path 不为空.
     *
     * @param taskId            待合成任务 ID
     * @param composeConfigJson ClipComposeConfig 的 JSON,见方案文档 §1.4
     */
    void composeTask(Long taskId, String composeConfigJson);

    /**
     * 工作室模式 - 复用: 拷贝其他任务(如 reid-video 任务)的 events 与 cache,
     * 直接进入 editing 阶段,跳过重新识别.
     *
     * @param sourceTaskId 来源任务 ID(必须属于当前用户)
     * @return 新建的工作室任务 ID
     */
    Long reuseTask(Long sourceTaskId);

    BballClipTask getTaskStatus(Long taskId);

    List<BballClipTask> listMyTasks(BballClipTask query);

    int deleteTaskByIds(Long[] taskIds);

    String getOutputFilePath(Long taskId);
}
