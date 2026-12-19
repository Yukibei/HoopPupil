package hoop.ballshow.ai.clip.service.impl.support;

import hoop.ballshow.ai.clip.domain.BballClipTask;
import hoop.ballshow.ai.clip.mapper.BballClipTaskMapper;
import hoop.ballshow.ai.clip.support.ClipTaskLimits;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.file.FileUploadUtils;
import hoop.ballshow.common.utils.file.MimeTypeUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import javax.annotation.Resource;
import java.io.File;

/**
 * 剪辑任务工厂.
 *
 * 职责(单一):
 * 1. 把 MultipartFile 持久化为 BballClipTask 初始记录(quick / analyze 模式入口共用)
 * 2. 归档已完成任务(校验输出文件是否依然可读,缺失则降级为 failed)
 * 3. 路径解析与目录构造(profile URL ↔ 物理文件)
 *
 * 注意: 不负责 Python 调用、不负责 detect/compose 流水线 — 那是 Handler 的职责。
 */
@Component
public class ClipTaskFactory
{
    @Resource
    private BballClipTaskMapper clipTaskMapper;

    @Value("${ballshow.profile}")
    private String uploadPath;

    /**
     * 上传素材后落初始任务记录(快速模式 + 工作室 analyze 模式都走此入口).
     */
    public BballClipTask persistInitialTask(
        MultipartFile file, String clipType, String configJson, Long reusedFromTaskId)
    {
        String normalizedClipType = normalizeClipType(clipType);
        String inputVideoUrl;
        try
        {
            inputVideoUrl = FileUploadUtils.upload(
                uploadPath + "/ai-video/clip/source",
                file,
                MimeTypeUtils.VIDEO_EXTENSION,
                false,
                ClipTaskLimits.MAX_VIDEO_SIZE_BYTES
            );
        }
        catch (Exception e)
        {
            throw new RuntimeException("video upload failed: " + e.getMessage(), e);
        }

        return persistSource(inputVideoUrl, file.getOriginalFilename(), normalizedClipType, configJson, reusedFromTaskId);
    }

    public BballClipTask persistSource(String inputVideoUrl, String filename, String normalizedClipType,
                                       String configJson, Long reusedFromTaskId)
    {
        BballClipTask task = new BballClipTask();
        task.setUserId(SecurityUtils.getUserId());
        task.setClipType(normalizedClipType);
        task.setTitle(resolveTitle(filename));
        task.setInputVideoUrl(inputVideoUrl);
        task.setConfigJson(configJson);
        task.setReusedFromTaskId(reusedFromTaskId);
        task.setStatus("0");
        task.setPhase("queued");
        task.setProgress(0);
        task.setSegmentCount(0);
        task.setEventCount(0);
        task.setIsDraft(0);
        task.setCreateBy(SecurityUtils.getUsername());
        task.setCreateTime(DateUtils.getNowDate());
        clipTaskMapper.insertTask(task);
        return task;
    }

    /**
     * 已完成任务的合规归档:
     * - status=2 但产物文件不存在时降级为 failed
     * - 既无产物又无事件时给"未命中目标球员"的提示
     */
    public BballClipTask normalizeCompletedTask(BballClipTask task)
    {
        if (task == null || !"2".equals(task.getStatus()))
        {
            return task;
        }

        String outputVideoUrl = task.getOutputVideoUrl();
        if (outputVideoUrl != null && !outputVideoUrl.trim().isEmpty())
        {
            File outputFile = resolveProfileFile(outputVideoUrl);
            if (outputFile.exists())
            {
                return task;
            }
            return markTaskAsFailed(task, "历史成片文件不存在，请重新生成目标球员集锦");
        }

        String errorMessage = task.getEventCount() != null && task.getEventCount() > 0
            ? "历史成片任务缺少视频地址，请重新生成目标球员集锦"
            : "目标球员没有命中可生成的高光片段";
        return markTaskAsFailed(task, errorMessage);
    }

    /**
     * 标记任务失败(数据库 + 内存对象同步).
     */
    public BballClipTask markTaskAsFailed(BballClipTask task, String errorMessage)
    {
        BballClipTask update = new BballClipTask();
        update.setTaskId(task.getTaskId());
        update.setStatus("3");
        update.setPhase("failed");
        update.setProgress(100);
        update.setOutputVideoUrl(null);
        update.setErrorMsg(truncateError(errorMessage));
        update.setUpdateBy("system");
        clipTaskMapper.updateTask(update);

        task.setStatus("3");
        task.setPhase("failed");
        task.setProgress(100);
        task.setOutputVideoUrl(null);
        task.setErrorMsg(truncateError(errorMessage));
        return task;
    }

    /**
     * /profile/xxx URL → 实际文件 File.
     */
    public File resolveProfileFile(String profileUrl)
    {
        String relative = profileUrl.replaceFirst("^/profile/?", "");
        String basePath = uploadPath.endsWith(File.separator) ? uploadPath : uploadPath + File.separator;
        return new File(basePath + relative.replace("/", File.separator));
    }

    /**
     * 物理路径 → /profile URL.
     */
    public String toProfileUrl(String outputPath)
    {
        if (outputPath == null || outputPath.isEmpty())
        {
            return outputPath;
        }
        String normalizedOutput = outputPath.replace("\\", "/");
        if (normalizedOutput.startsWith("/profile/"))
        {
            return normalizedOutput;
        }
        String normalizedUploadPath = uploadPath.replace("\\", "/");
        if (!normalizedOutput.startsWith(normalizedUploadPath))
        {
            return normalizedOutput;
        }
        String relative = normalizedOutput.substring(normalizedUploadPath.length());
        if (!relative.startsWith("/"))
        {
            relative = "/" + relative;
        }
        return "/profile" + relative;
    }

    public File buildOutputDir()
    {
        File outputDir = new File(uploadPath, "ai-video" + File.separator + "clip");
        if (!outputDir.exists() && !outputDir.mkdirs())
        {
            throw new IllegalStateException("failed to create clip output dir: " + outputDir.getAbsolutePath());
        }
        return outputDir;
    }

    public String normalizeClipType(String clipType)
    {
        String normalized = clipType == null ? "" : clipType.trim().toLowerCase();
        if (!"trim".equals(normalized))
        {
            throw new IllegalArgumentException("clipType must be trim for scoring task");
        }
        return normalized;
    }

    public static String truncateError(String message)
    {
        if (message == null)
        {
            return "clip task failed";
        }
        return message.length() > 1000 ? message.substring(0, 1000) : message;
    }

    private String resolveTitle(String originalFilename)
    {
        if (originalFilename == null || originalFilename.trim().isEmpty())
        {
            return "scoring-highlight-task";
        }
        int dotIndex = originalFilename.lastIndexOf('.');
        return dotIndex > 0 ? originalFilename.substring(0, dotIndex) : originalFilename;
    }
}
