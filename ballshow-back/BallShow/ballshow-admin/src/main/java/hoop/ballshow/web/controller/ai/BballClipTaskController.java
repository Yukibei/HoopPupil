package hoop.ballshow.web.controller.ai;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import hoop.ballshow.ai.client.VideoClipClient;
import hoop.ballshow.ai.clip.domain.BballClipTask;
import hoop.ballshow.ai.clip.service.IBballClipTaskService;
import hoop.ballshow.ai.clip.support.ClipTaskLimits;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.common.exception.ServiceException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.FileCopyUtils;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import javax.servlet.http.HttpServletResponse;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/basketball/ai-video/clip-task")
public class BballClipTaskController extends BaseController
{
    private static final Logger log = LoggerFactory.getLogger(BballClipTaskController.class);
    private static final Pattern VIDEO_EXT_PATTERN = Pattern.compile(
        ".*\\.(mp4|avi|mov|mkv|webm)$",
        Pattern.CASE_INSENSITIVE
    );
    private static final long MAX_VIDEO_SIZE = ClipTaskLimits.MAX_VIDEO_SIZE_BYTES;

    private final IBballClipTaskService clipTaskService;
    private final ObjectMapper objectMapper;
    private final VideoClipClient videoClipClient;

    public BballClipTaskController(IBballClipTaskService clipTaskService, ObjectMapper objectMapper, VideoClipClient videoClipClient)
    {
        this.clipTaskService = clipTaskService;
        this.objectMapper = objectMapper;
        this.videoClipClient = videoClipClient;
    }

    @PreAuthorize("@ss.hasPermi('basketball:aivideo:create')")
    @PostMapping("/preview")
    public void preview(@RequestParam("video") MultipartFile video, HttpServletResponse response)
    {
        AjaxResult validation = validateVideo(video);
        if (validation != null)
        {
            throw new ServiceException(String.valueOf(validation.get(AjaxResult.MSG_TAG)));
        }
        videoClipClient.streamPreview(video, response);
    }

    @Log(title = "得分集锦任务", businessType = BusinessType.INSERT)
    @PreAuthorize("@ss.hasPermi('basketball:aivideo:create')")
    @PostMapping("/create")
    public AjaxResult create(
        @RequestParam("video") MultipartFile video,
        @RequestParam(value = "clipType", defaultValue = "trim") String clipType,
        @RequestParam(value = "config", required = false) String config)
    {
        AjaxResult validation = validateVideo(video);
        if (validation != null)
        {
            return validation;
        }
        Long taskId = clipTaskService.createTask(video, clipType, config);
        return AjaxResult.success("clip task created", taskId);
    }

    /**
     * 工作室模式 - 阶段 1: 仅识别得分事件,不合成视频.
     * 完成后任务进入 phase=editing,前端通过 status 接口拉 events 编辑.
     */
    @Log(title = "得分集锦工作室-识别", businessType = BusinessType.INSERT)
    @PreAuthorize("@ss.hasPermi('basketball:aivideo:create')")
    @PostMapping("/analyze")
    public AjaxResult analyze(
        @RequestParam("video") MultipartFile video,
        @RequestParam(value = "clipType", defaultValue = "trim") String clipType,
        @RequestParam(value = "config", required = false) String config)
    {
        AjaxResult validation = validateVideo(video);
        if (validation != null)
        {
            return validation;
        }
        Long taskId = clipTaskService.analyzeTask(video, clipType, config);
        return AjaxResult.success("clip analyze submitted", taskId);
    }

    /**
     * 工作室模式 - 阶段 2: 用前端编辑后的事件列表合成最终视频.
     * 要求任务处于 editing 阶段,且 cache_path 已就绪.
     *
     * @param taskId        待合成任务 ID
     * @param composeConfig ClipComposeConfig 的 JSON 文本,见方案文档 §1.4
     */
    @Log(title = "得分集锦工作室-合成", businessType = BusinessType.UPDATE)
    @PreAuthorize("@ss.hasPermi('basketball:aivideo:edit')")
    @PostMapping("/compose/{taskId}")
    public AjaxResult compose(
        @PathVariable Long taskId,
        @RequestParam("composeConfig") String composeConfig)
    {
        if (composeConfig == null || composeConfig.trim().isEmpty())
        {
            return AjaxResult.error("composeConfig is required");
        }
        try
        {
            clipTaskService.composeTask(taskId, composeConfig);
            return AjaxResult.success("clip compose submitted");
        }
        catch (IllegalArgumentException | IllegalStateException e)
        {
            return AjaxResult.error(e.getMessage());
        }
    }

    /**
     * 工作室模式 - 复用: 拷贝来源任务的 events + cache,直接进入 editing.
     * 来源任务通常是 reid-video / 已完成的 clip-task,必须属于当前用户.
     */
    @Log(title = "得分集锦工作室-复用", businessType = BusinessType.INSERT)
    @PreAuthorize("@ss.hasPermi('basketball:aivideo:create')")
    @PostMapping("/reuse")
    public AjaxResult reuse(@RequestParam("sourceTaskId") Long sourceTaskId)
    {
        if (sourceTaskId == null)
        {
            return AjaxResult.error("sourceTaskId is required");
        }
        try
        {
            Long taskId = clipTaskService.reuseTask(sourceTaskId);
            return AjaxResult.success("clip task reused", taskId);
        }
        catch (IllegalStateException e)
        {
            return AjaxResult.error(e.getMessage());
        }
    }

    @PreAuthorize("@ss.hasPermi('basketball:aivideo:query')")
    @GetMapping("/status/{taskId}")
    public AjaxResult status(@PathVariable Long taskId)
    {
        BballClipTask task = clipTaskService.getTaskStatus(taskId);
        if (task == null)
        {
            return AjaxResult.error("clip task not found");
        }
        return AjaxResult.success(toTaskPayload(task));
    }

    @PreAuthorize("@ss.hasPermi('basketball:aivideo:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballClipTask query)
    {
        startPage();
        List<Map<String, Object>> rows = clipTaskService.listMyTasks(query)
            .stream()
            .map(this::toTaskPayload)
            .collect(Collectors.toList());
        return getDataTable(rows);
    }

    @Log(title = "得分集锦任务", businessType = BusinessType.DELETE)
    @PreAuthorize("@ss.hasPermi('basketball:aivideo:remove')")
    @DeleteMapping("/{taskIds}")
    public AjaxResult remove(@PathVariable Long[] taskIds)
    {
        return toAjax(clipTaskService.deleteTaskByIds(taskIds));
    }

    @PreAuthorize("@ss.hasPermi('basketball:aivideo:query')")
    @GetMapping("/download/{taskId}")
    public void download(@PathVariable Long taskId, HttpServletResponse response)
    {
        String filePath = clipTaskService.getOutputFilePath(taskId);
        if (filePath == null)
        {
            writeNotFound(response, "clip output does not exist");
            return;
        }

        File file = new File(filePath);
        if (!file.exists())
        {
            writeNotFound(response, "clip output does not exist");
            return;
        }

        response.setContentType("video/mp4");
        response.setHeader("Content-Disposition", "attachment; filename=" + encodeFilename(file.getName()));
        response.setContentLengthLong(file.length());

        try (FileInputStream inputStream = new FileInputStream(file))
        {
            FileCopyUtils.copy(inputStream, response.getOutputStream());
            response.flushBuffer();
        }
        catch (IOException e)
        {
            log.error("clip task[{}] download failed: {}", taskId, e.getMessage(), e);
        }
    }

    private AjaxResult validateVideo(MultipartFile video)
    {
        if (video == null || video.isEmpty())
        {
            return AjaxResult.error("please upload a video file");
        }
        String fileName = video.getOriginalFilename();
        if (fileName == null || !VIDEO_EXT_PATTERN.matcher(fileName).matches())
        {
            return AjaxResult.error("only mp4/avi/mov/mkv/webm videos are supported");
        }
        if (video.getSize() > MAX_VIDEO_SIZE)
        {
            return AjaxResult.error("video size must not exceed 500MB");
        }
        return null;
    }

    private Map<String, Object> toTaskPayload(BballClipTask task)
    {
        Map<String, Object> payload = objectMapper.convertValue(
            task,
            new TypeReference<LinkedHashMap<String, Object>>() {}
        );
        payload.put("events", readEvents(task.getEventsJson()));
        return payload;
    }

    private List<Map<String, Object>> readEvents(String eventsJson)
    {
        if (eventsJson == null || eventsJson.trim().isEmpty())
        {
            return Collections.emptyList();
        }
        try
        {
            List<Map<String, Object>> events = objectMapper.readValue(
                eventsJson,
                new TypeReference<List<Map<String, Object>>>() {}
            );
            return events.stream()
                .map(this::normalizeEventPayload)
                .collect(Collectors.toList());
        }
        catch (IOException e)
        {
            log.warn("failed to parse clip events json: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    private Map<String, Object> normalizeEventPayload(Map<String, Object> event)
    {
        Map<String, Object> normalized = new LinkedHashMap<String, Object>(event);
        putAlias(normalized, "timeSec", "time_sec");
        putAlias(normalized, "frameIdx", "frame_idx");
        putAlias(normalized, "personId", "person_id");
        putAlias(normalized, "isHighlight", "is_highlight");
        putAlias(normalized, "preSec", "pre_sec");
        putAlias(normalized, "postSec", "post_sec");
        putAlias(normalized, "transitionAfter", "transition_after");
        return normalized;
    }

    private void putAlias(Map<String, Object> payload, String targetKey, String sourceKey)
    {
        if (!payload.containsKey(targetKey) && payload.containsKey(sourceKey))
        {
            payload.put(targetKey, payload.get(sourceKey));
        }
    }

    private String encodeFilename(String fileName)
    {
        try
        {
            return URLEncoder.encode(fileName, StandardCharsets.UTF_8.name()).replace("+", "%20");
        }
        catch (IOException e)
        {
            return fileName;
        }
    }

    private void writeNotFound(HttpServletResponse response, String message)
    {
        try
        {
            response.setStatus(HttpServletResponse.SC_NOT_FOUND);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write(message);
        }
        catch (IOException ignored)
        {
            // ignored
        }
    }
}
