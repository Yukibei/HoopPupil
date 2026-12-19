package hoop.ballshow.ai.clip.service.impl.support;

import hoop.ballshow.ai.client.VideoClipClient;
import hoop.ballshow.ai.clip.domain.BballClipTask;
import hoop.ballshow.ai.clip.mapper.BballClipTaskMapper;
import hoop.ballshow.ai.clip.support.ClipTaskConfigSupport;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static hoop.ballshow.ai.clip.service.impl.support.ClipAnalyzePhaseHandler.asString;
import static hoop.ballshow.ai.clip.service.impl.support.ClipAnalyzePhaseHandler.countEvents;
import static hoop.ballshow.ai.clip.service.impl.support.ClipAnalyzePhaseHandler.defaultEventsPayload;
import static hoop.ballshow.ai.clip.service.impl.support.ClipAnalyzePhaseHandler.ensureDone;

/**
 * 合成阶段执行器,覆盖两条路径:
 *
 * 1. 快速模式 ({@link #runQuick}) — 旧 createTask 行为:detect+scoring 串联,一次出片
 * 2. 工作室模式 ({@link #runStudio}) — analyze 之后,用户编辑 events 后单独触发合成
 *
 * 关键差异:
 * - 快速模式直接走 Python 默认 scoring(skip_detect)
 * - 工作室模式把前端 ClipComposeConfig 翻译成 Python 侧 segments-based config
 */
@Component
public class ClipComposePhaseHandler
{
    private static final Logger log = LoggerFactory.getLogger(ClipComposePhaseHandler.class);

    /** 工作室模式默认事件前置秒(进入合成 segments 时使用) */
    private static final double DEFAULT_PRE_SEC = 2.0;
    /** 工作室模式默认事件后置秒 */
    private static final double DEFAULT_POST_SEC = 1.5;

    @Resource
    private BballClipTaskMapper clipTaskMapper;

    @Resource
    private VideoClipClient videoClipClient;

    @Resource
    private ClipTaskConfigSupport configSupport;

    @Resource
    private ClipTaskFactory clipTaskFactory;

    @Resource
    private ClipAnalyzePhaseHandler analyzeHandler;

    /**
     * 快速模式: 上传 → detect_only → skip_detect 一条龙(旧行为).
     */
    public void runQuick(Long taskId)
    {
        BballClipTask update = new BballClipTask();
        update.setTaskId(taskId);
        update.setUpdateBy("system");
        long startedAt = System.currentTimeMillis();

        try
        {
            BballClipTask task = analyzeHandler.requireTask(taskId);
            String pythonInputPath = analyzeHandler.uploadSourceToPython(task, update);
            String outputDir = clipTaskFactory.buildOutputDir().getAbsolutePath();
            Map<String, Object> baseConfig = configSupport.readConfig(task.getConfigJson());

            if (hasExplicitSegments(baseConfig))
            {
                update.setPhase("clipping");
                update.setProgress(30);
                clipTaskMapper.updateTask(update);

                Map<String, Object> clippingResult = videoClipClient.processClip(
                    task.getClipType(),
                    pythonInputPath,
                    outputDir,
                    configSupport.writeJson(baseConfig)
                );
                ensureDone(clippingResult, "segment clipping failed");
                finishTask(update, clippingResult, startedAt);
                log.info("clip task[{}] completed by explicit segments: segments={}, events={}",
                    taskId, update.getSegmentCount(), update.getEventCount());
                return;
            }

            // 阶段 1: detect_only
            Map<String, Object> detectResult = analyzeHandler.runDetectPhase(task, pythonInputPath, outputDir, update);
            update.setCachePath(asString(detectResult.get("cache_path")));
            update.setProgress(60);
            clipTaskMapper.updateTask(update);

            // 阶段 2: skip_detect 完成合成
            Map<String, Object> scoringResult = runScoringPhase(task, pythonInputPath, outputDir, update);
            finishTask(update, scoringResult, startedAt);
            log.info("clip task[{}] completed: segments={}, events={}",
                taskId, update.getSegmentCount(), update.getEventCount());
        }
        catch (Exception e)
        {
            analyzeHandler.failTask(update, startedAt, e);
        }
    }

    /**
     * 工作室模式: 读 edit_config_json,把 events 翻译为 segments,跑合成.
     */
    public void runStudio(Long taskId)
    {
        BballClipTask update = new BballClipTask();
        update.setTaskId(taskId);
        update.setUpdateBy("system");
        long startedAt = System.currentTimeMillis();

        try
        {
            BballClipTask task = analyzeHandler.requireTask(taskId);
            if (task.getCachePath() == null || task.getCachePath().isEmpty())
            {
                throw new IllegalStateException("compose requires cache_path");
            }

            Map<String, Object> editConfig = configSupport.readConfig(task.getEditConfigJson());
            Map<String, Object> pythonConfig = buildComposeConfigForPython(editConfig);
            // 复用任务的 pythonInputPath 临时文件可能已过期,缺失时自动从源视频重新上传
            String pythonInputPath = resolvePythonInputForCompose(task, update);

            String outputDir = clipTaskFactory.buildOutputDir().getAbsolutePath();
            update.setPhase("composing");
            update.setProgress(70);
            clipTaskMapper.updateTask(update);

            Map<String, Object> composeResult = videoClipClient.processClip(
                task.getClipType(),
                pythonInputPath,
                outputDir,
                configSupport.writeJson(pythonConfig)
            );
            ensureDone(composeResult, "compose failed");
            finishTask(update, composeResult, startedAt);

            log.info("clip task[{}] compose done: segments={}, events={}",
                taskId, update.getSegmentCount(), update.getEventCount());
        }
        catch (Exception e)
        {
            analyzeHandler.failTask(update, startedAt, e);
        }
    }

    /**
     * 解析 compose 阶段所需的 Python 侧输入路径.
     * - 任务记录的 pythonInputPath 仍可用 → 直接返回
     * - 缺失或文件不存在(reuse 任务常见) → 从原始视频重新上传到 Python 服务
     */
    private String resolvePythonInputForCompose(BballClipTask task, BballClipTask update)
    {
        String pythonInputPath = task.getPythonInputPath();
        if (pythonInputPath != null && !pythonInputPath.trim().isEmpty()
            && new java.io.File(pythonInputPath).exists())
        {
            return pythonInputPath;
        }

        log.info("clip task[{}] python input missing, re-uploading source before compose: {}",
            task.getTaskId(), pythonInputPath);
        return analyzeHandler.uploadSourceToPython(task, update);
    }

    /**
     * 把前端 ClipComposeConfig 翻译为 Python 侧 segments 格式.
     */
    public Map<String, Object> buildComposeConfigForPython(Map<String, Object> editConfig)
    {
        Map<String, Object> pythonConfig = new LinkedHashMap<String, Object>();
        pythonConfig.put("mode", "segments");

        Object explicitSegments = editConfig.get("segments");
        if (explicitSegments instanceof List && !((List<?>) explicitSegments).isEmpty())
        {
            pythonConfig.put("segments", explicitSegments);
        }
        else
        {
            Object events = editConfig.get("events");
            List<Map<String, Object>> segments = configSupport.eventsToSegments(events, DEFAULT_PRE_SEC, DEFAULT_POST_SEC);
            pythonConfig.put("segments", segments);
        }

        copyIfPresent(editConfig, pythonConfig, "personFilter", "person_filter");
        copyIfPresent(editConfig, pythonConfig, "bgm", "bgm");
        copyIfPresent(editConfig, pythonConfig, "bgmVolume", "bgm_volume");
        copyIfPresent(editConfig, pythonConfig, "originalVolume", "original_volume");
        copyIfPresent(editConfig, pythonConfig, "watermark", "watermark");
        copyIfPresent(editConfig, pythonConfig, "ratio", "ratio");
        copyIfPresent(editConfig, pythonConfig, "ratioStrategy", "ratio_strategy");
        copyIfPresent(editConfig, pythonConfig, "filter", "filter");
        copyIfPresent(editConfig, pythonConfig, "transition", "transition");
        copyIfPresent(editConfig, pythonConfig, "introOutro", "intro_outro");
        copyIfPresent(editConfig, pythonConfig, "subtitleStyle", "subtitle_style");
        copyIfPresent(editConfig, pythonConfig, "subtitleText", "subtitle_text");
        copyIfPresent(editConfig, pythonConfig, "autoSubtitle", "auto_subtitle");
        copyIfPresent(editConfig, pythonConfig, "watermarkPositions", "watermark_positions");
        copyIfPresent(editConfig, pythonConfig, "watermarkStrength", "watermark_strength");
        copyIfPresent(editConfig, pythonConfig, "enhanceModes", "enhance_modes");
        copyIfPresent(editConfig, pythonConfig, "outputResolution", "output_resolution");
        copyIfPresent(editConfig, pythonConfig, "brightness", "brightness");
        copyIfPresent(editConfig, pythonConfig, "sharpen", "sharpen");

        return pythonConfig;
    }

    private Map<String, Object> runScoringPhase(
        BballClipTask task, String pythonInputPath, String outputDir, BballClipTask update)
    {
        update.setPhase("scoring");
        update.setProgress(65);
        clipTaskMapper.updateTask(update);

        Map<String, Object> scoringOverrides = new HashMap<String, Object>();
        scoringOverrides.put("skip_detect", Boolean.TRUE);
        String scoringConfig = configSupport.mergeConfig(task.getConfigJson(), scoringOverrides);
        Map<String, Object> scoringResult = videoClipClient.processClip(
            task.getClipType(), pythonInputPath, outputDir, scoringConfig);
        ensureDone(scoringResult, "phase2 scoring failed");
        return scoringResult;
    }

    private void finishTask(BballClipTask update, Map<String, Object> result, long startedAt)
    {
        String outputVideoUrl = clipTaskFactory.toProfileUrl(asString(result.get("output_path")));
        if (outputVideoUrl == null || outputVideoUrl.isEmpty())
        {
            throw new RuntimeException(resolveMissingOutputMessage(result));
        }
        update.setPhase("packaging");
        update.setProgress(95);
        update.setOutputVideoUrl(outputVideoUrl);
        update.setEventsJson(configSupport.writeJson(defaultEventsPayload(result.get("events"))));
        update.setSegmentCount(asInteger(result.get("segment_count")));
        update.setEventCount(countEvents(result.get("events")));
        update.setCostSeconds((int) ((System.currentTimeMillis() - startedAt) / 1000));
        update.setStatus("2");
        update.setPhase("done");
        update.setProgress(100);
        clipTaskMapper.updateTask(update);
    }

    private boolean hasExplicitSegments(Map<String, Object> config)
    {
        if (config == null)
        {
            return false;
        }
        Object segments = config.get("segments");
        if (!(segments instanceof List) || ((List<?>) segments).isEmpty())
        {
            return false;
        }
        Object modeValue = config.get("mode");
        if (modeValue == null)
        {
            return false;
        }
        String mode = String.valueOf(modeValue).trim().toLowerCase();
        return "segments".equals(mode) || "manual".equals(mode);
    }

    private void copyIfPresent(Map<String, Object> src, Map<String, Object> dst, String srcKey, String dstKey)
    {
        if (src.containsKey(srcKey) && src.get(srcKey) != null)
        {
            dst.put(dstKey, src.get(srcKey));
        }
    }

    private static String resolveMissingOutputMessage(Map<String, Object> result)
    {
        String phase = asString(result.get("phase"));
        if ("scoring".equalsIgnoreCase(phase))
        {
            return "未识别到目标球员的有效高光事件";
        }
        return "剪辑服务未返回视频产物";
    }

    private static Integer asInteger(Object value)
    {
        if (value instanceof Number)
        {
            return ((Number) value).intValue();
        }
        if (value instanceof String && !((String) value).trim().isEmpty())
        {
            return Integer.valueOf((String) value);
        }
        return null;
    }
}
