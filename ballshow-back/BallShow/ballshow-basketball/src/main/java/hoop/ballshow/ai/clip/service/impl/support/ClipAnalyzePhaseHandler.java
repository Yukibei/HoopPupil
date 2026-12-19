package hoop.ballshow.ai.clip.service.impl.support;

import hoop.ballshow.ai.client.VideoClipClient;
import hoop.ballshow.ai.clip.domain.BballClipTask;
import hoop.ballshow.ai.clip.mapper.BballClipTaskMapper;
import hoop.ballshow.ai.clip.support.ClipTaskConfigSupport;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;
import java.io.File;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

/**
 * 工作室模式 - 阶段 1: 仅 detect,产物 events_json + cache_path,phase=editing.
 *
 * 职责(单一):
 * - 上传素材到 Python 算法服务
 * - 调用 analyze_only 跑识别并返回候选事件
 * - 把 events 与 cache_path 写回任务,phase 转 editing
 *
 * 不负责合成 — 那是 ClipComposePhaseHandler 的职责.
 */
@Component
public class ClipAnalyzePhaseHandler
{
    private static final Logger log = LoggerFactory.getLogger(ClipAnalyzePhaseHandler.class);

    @Resource
    private BballClipTaskMapper clipTaskMapper;

    @Resource
    private VideoClipClient videoClipClient;

    @Resource
    private ClipTaskConfigSupport configSupport;

    @Resource
    private ClipTaskFactory clipTaskFactory;

    public void run(Long taskId)
    {
        BballClipTask update = new BballClipTask();
        update.setTaskId(taskId);
        update.setUpdateBy("system");
        long startedAt = System.currentTimeMillis();

        try
        {
            BballClipTask task = requireTask(taskId);
            String pythonInputPath = uploadSourceToPython(task, update);
            String outputDir = clipTaskFactory.buildOutputDir().getAbsolutePath();

            Map<String, Object> detectResult = runAnalyzePhase(task, pythonInputPath, outputDir, update);
            update.setCachePath(asString(detectResult.get("cache_path")));
            update.setEventsJson(configSupport.writeJson(defaultEventsPayload(detectResult.get("events"))));
            update.setEventCount(countEvents(detectResult.get("events")));
            update.setStatus("1");
            update.setPhase("editing");
            update.setProgress(50);
            update.setCostSeconds((int) ((System.currentTimeMillis() - startedAt) / 1000));
            clipTaskMapper.updateTask(update);

            log.info("clip task[{}] analyze done, events={}, cache={}, awaiting compose",
                taskId, update.getEventCount(), update.getCachePath());
        }
        catch (Exception e)
        {
            failTask(update, startedAt, e);
        }
    }

    /**
     * 跑 detect_only 阶段(仅识别,不合成).
     * 公共方法 — 也被 ClipComposePhaseHandler 的快速模式复用.
     */
    public Map<String, Object> runDetectPhase(
        BballClipTask task, String pythonInputPath, String outputDir, BballClipTask update)
    {
        update.setPhase("detecting");
        update.setProgress(15);
        clipTaskMapper.updateTask(update);

        Map<String, Object> detectOverrides = new HashMap<String, Object>();
        detectOverrides.put("detect_only", Boolean.TRUE);
        String detectConfig = configSupport.mergeConfig(task.getConfigJson(), detectOverrides);
        Map<String, Object> detectResult = videoClipClient.processClip(
            task.getClipType(), pythonInputPath, outputDir, detectConfig);
        ensureDone(detectResult, "phase1 detect failed");
        return detectResult;
    }

    /**
     * 工作室 analyze 阶段: 建缓存 + 跑事件分析,但不渲染视频.
     */
    public Map<String, Object> runAnalyzePhase(
        BballClipTask task, String pythonInputPath, String outputDir, BballClipTask update)
    {
        update.setPhase("detecting");
        update.setProgress(15);
        clipTaskMapper.updateTask(update);

        Map<String, Object> analyzeOverrides = new HashMap<String, Object>();
        analyzeOverrides.put("analyze_only", Boolean.TRUE);
        String analyzeConfig = configSupport.mergeConfig(task.getConfigJson(), analyzeOverrides);
        Map<String, Object> analyzeResult = videoClipClient.processClip(
            task.getClipType(), pythonInputPath, outputDir, analyzeConfig);
        ensureDone(analyzeResult, "analyze phase failed");
        return analyzeResult;
    }

    /**
     * 上传素材到 Python 服务,返回 Python 侧文件路径.
     * 公共方法 — 也被 ClipComposePhaseHandler 的快速模式复用.
     */
    public String uploadSourceToPython(BballClipTask task, BballClipTask update)
    {
        File sourceVideo = clipTaskFactory.resolveProfileFile(task.getInputVideoUrl());
        if (!sourceVideo.exists())
        {
            throw new RuntimeException("source video does not exist: " + sourceVideo.getAbsolutePath());
        }
        update.setStatus("1");
        update.setPhase("uploading");
        update.setProgress(5);
        clipTaskMapper.updateTask(update);

        String pythonInputPath = videoClipClient.uploadVideo(sourceVideo);
        update.setPythonInputPath(pythonInputPath);
        update.setProgress(10);
        clipTaskMapper.updateTask(update);
        return pythonInputPath;
    }

    public void failTask(BballClipTask update, long startedAt, Exception e)
    {
        update.setStatus("3");
        update.setPhase("failed");
        update.setProgress(100);
        update.setCostSeconds((int) ((System.currentTimeMillis() - startedAt) / 1000));
        update.setErrorMsg(ClipTaskFactory.truncateError(e.getMessage()));
        clipTaskMapper.updateTask(update);
        log.error("clip task[{}] failed: {}", update.getTaskId(), e.getMessage(), e);
    }

    public BballClipTask requireTask(Long taskId)
    {
        BballClipTask task = clipTaskMapper.selectByTaskId(taskId);
        if (task == null)
        {
            throw new RuntimeException("clip task does not exist");
        }
        return task;
    }

    public static void ensureDone(Map<String, Object> result, String fallbackMessage)
    {
        String status = Objects.toString(result.get("status"), "");
        if (!"done".equalsIgnoreCase(status))
        {
            String error = result.get("error") == null ? null : String.valueOf(result.get("error"));
            throw new RuntimeException(error != null && !error.isEmpty() ? error : fallbackMessage);
        }
    }

    public static String asString(Object value)
    {
        return value == null ? null : String.valueOf(value);
    }

    public static Integer countEvents(Object events)
    {
        if (events instanceof java.util.List)
        {
            return ((java.util.List<?>) events).size();
        }
        return 0;
    }

    public static Object defaultEventsPayload(Object events)
    {
        return events == null ? new java.util.ArrayList<Object>() : events;
    }
}
