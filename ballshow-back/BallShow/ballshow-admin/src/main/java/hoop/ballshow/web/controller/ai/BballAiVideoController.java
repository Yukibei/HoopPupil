package hoop.ballshow.web.controller.ai;

import java.io.File;
import java.io.FileInputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import javax.servlet.http.HttpServletResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import hoop.ballshow.ai.client.VideoClipClient;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.ai.domain.BballAiVideo;
import hoop.ballshow.ai.service.IBballAiVideoService;
import hoop.ballshow.common.core.page.TableDataInfo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * AI视频创作Controller
 *
 * @author yuki
 * @date 2026-03-04
 */
@RestController
@RequestMapping("/basketball/ai-video")
public class BballAiVideoController extends BaseController
{
    private static final Logger log = LoggerFactory.getLogger(BballAiVideoController.class);

    @Autowired
    private IBballAiVideoService bballAiVideoService;

    @Autowired
    private VideoClipClient videoClipClient;

    @Value("${ballshow.profile}")
    private String uploadPath;

    /**
     * 创建AI视频任务
     */
    @PreAuthorize("@ss.hasPermi('basketball:aivideo:create')")
    @Log(title = "AI视频创作", businessType = BusinessType.INSERT)
    @PostMapping("/create")
    public AjaxResult create(@RequestBody BballAiVideo bballAiVideo)
    {
        if (bballAiVideo == null) {
            return AjaxResult.error("请求体不能为空");
        }
        if (bballAiVideo.getPlayerId() == null) {
            return AjaxResult.error("playerId不能为空");
        }
        if (bballAiVideo.getDuration() == null || bballAiVideo.getDuration() < 3 || bballAiVideo.getDuration() > 60) {
            return AjaxResult.error("duration范围应为3~60秒");
        }
        // videoType 白名单校验
        String videoType = bballAiVideo.getVideoType();
        if (videoType == null || videoType.isEmpty()) {
            bballAiVideo.setVideoType("highlight");
        } else if (!"highlight".equals(videoType) && !"star_compare".equals(videoType) && !"custom".equals(videoType)) {
            return AjaxResult.error("videoType必须是highlight、star_compare或custom");
        }
        // star_compare 模式要求 nbaStarId 非空
        if ("star_compare".equals(bballAiVideo.getVideoType()) && bballAiVideo.getNbaStarId() == null) {
            return AjaxResult.error("球星对比模式必须选择NBA球星");
        }
        Long videoId = bballAiVideoService.createVideoTask(bballAiVideo);
        return success(videoId);
    }

    /**
     * 【新增】创建AI创意视频任务（支持文字/图片/视频输入）
     * 支持三种模式：
     * - text: 纯文字描述生成视频
     * - image: 上传图片生成视频
     * - video: 上传视频进行AI处理
     */
    @PreAuthorize("@ss.hasPermi('basketball:aivideo:create')")
    @Log(title = "AI创意视频创作", businessType = BusinessType.INSERT)
    @PostMapping("/create-creative")
    public AjaxResult createCreative(@RequestBody BballAiVideo bballAiVideo)
    {
        if (bballAiVideo == null) {
            return AjaxResult.error("请求体不能为空");
        }
        // 验证输入类型
        String inputType = bballAiVideo.getInputType();
        if (inputType == null || inputType.isEmpty()) {
            return AjaxResult.error("inputType不能为空(text/image/video)");
        }
        if (!"text".equals(inputType) && !"image".equals(inputType) && !"video".equals(inputType)) {
            return AjaxResult.error("inputType必须是text、image或video");
        }
        // 文字模式必须有prompt
        if ("text".equals(inputType) && (bballAiVideo.getPrompt() == null || bballAiVideo.getPrompt().isEmpty())) {
            return AjaxResult.error("文字模式必须输入prompt描述");
        }
        // 图片/视频模式必须有inputUrl
        if (("image".equals(inputType) || "video".equals(inputType))
                && (bballAiVideo.getInputUrl() == null || bballAiVideo.getInputUrl().isEmpty())) {
            return AjaxResult.error("图片/视频模式必须上传素材");
        }
        // 验证时长范围
        if (bballAiVideo.getDuration() != null && (bballAiVideo.getDuration() < 1 || bballAiVideo.getDuration() > 60)) {
            return AjaxResult.error("duration范围应为1~60秒");
        }
        Long videoId = bballAiVideoService.createCreativeVideoTask(bballAiVideo);
        return success(videoId);
    }

    /**
     * 视频剪辑（上传视频到Python服务 → 调用剪辑处理 → 返回结果URL）
     */
    @PreAuthorize("@ss.hasPermi('basketball:aivideo:create')")
    @Log(title = "视频剪辑", businessType = BusinessType.INSERT)
    @PostMapping("/clip")
    public AjaxResult clip(
        @RequestParam("video") MultipartFile video,
        @RequestParam("clipType") String clipType,
        @RequestParam(value = "config", required = false) String config)
    {
        if (video == null || video.isEmpty())
        {
            return AjaxResult.error("请上传视频文件");
        }
        if (clipType == null || clipType.trim().isEmpty())
        {
            return AjaxResult.error("clipType 不能为空");
        }

        try
        {
            String inputPath = videoClipClient.uploadVideo(video);
            String outputDir = buildClipOutputDir();
            Map<String, Object> processResult = videoClipClient.processClip(clipType.trim(), inputPath, outputDir, config);
            String status = Objects.toString(processResult.get("status"), "");
            if (!"done".equalsIgnoreCase(status))
            {
                return AjaxResult.error(Objects.toString(processResult.get("error"), "视频剪辑失败"));
            }

            String outputPath = Objects.toString(processResult.get("output_path"), "");
            Map<String, Object> data = new HashMap<>();
            data.put("status", status);
            data.put("clipType", clipType);
            data.put("durationSec", processResult.get("duration_sec"));
            data.put("outputPath", outputPath);
            data.put("outputUrl", toProfileUrl(outputPath));

            // 透传 scoring 事件列表（智能剪辑 trim 模式）
            if (processResult.containsKey("events"))
            {
                data.put("events", processResult.get("events"));
            }

            return AjaxResult.success(data);
        }
        catch (IllegalArgumentException e)
        {
            return AjaxResult.error(e.getMessage());
        }
        catch (Exception e)
        {
            log.error("视频剪辑失败: {}", e.getMessage(), e);
            return AjaxResult.error("视频剪辑失败: " + e.getMessage());
        }
    }

    @PreAuthorize("@ss.hasPermi('basketball:aivideo:query')")
    @GetMapping("/status/{videoId}")
    public AjaxResult status(@PathVariable("videoId") Long videoId)
    {
        BballAiVideo video = bballAiVideoService.selectBballAiVideoByVideoId(videoId);
        // 顺便增加播放计数（查看详情视为一次播放）
        if (video != null && "2".equals(video.getStatus()))
        {
            bballAiVideoService.incrementViewCount(videoId);
        }
        return success(video);
    }

    /**
     * 查询我的视频列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:aivideo:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballAiVideo bballAiVideo)
    {
        startPage();
        List<BballAiVideo> list = bballAiVideoService.selectBballAiVideoList(bballAiVideo);
        return getDataTable(list);
    }

    /**
     * 删除AI视频
     */
    @PreAuthorize("@ss.hasPermi('basketball:aivideo:remove')")
    @Log(title = "AI视频创作", businessType = BusinessType.DELETE)
    @DeleteMapping("/{videoIds}")
    public AjaxResult remove(@PathVariable Long[] videoIds)
    {
        return toAjax(bballAiVideoService.deleteBballAiVideoByVideoIds(videoIds));
    }

    /**
     * 【阶段五新增】主动同步外部API状态
     */
    @PreAuthorize("@ss.hasPermi('basketball:aivideo:edit')")
    @Log(title = "AI视频状态同步", businessType = BusinessType.UPDATE)
    @PostMapping("/sync/{videoId}")
    public AjaxResult syncStatus(@PathVariable("videoId") Long videoId)
    {
        BballAiVideo video = bballAiVideoService.syncExternalStatus(videoId);
        if (video == null)
        {
            return AjaxResult.error("视频不存在");
        }
        return success(video);
    }

    /**
     * 【阶段五新增】视频文件下载
     */
    private String buildClipOutputDir()
    {
        File outputDir = new File(uploadPath, "ai-video" + File.separator + "clip");
        if (!outputDir.exists() && !outputDir.mkdirs())
        {
            throw new IllegalStateException("无法创建剪辑输出目录: " + outputDir.getAbsolutePath());
        }
        return outputDir.getAbsolutePath();
    }

    private String toProfileUrl(String outputPath)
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

    @PreAuthorize("@ss.hasPermi('basketball:aivideo:query')")
    @GetMapping("/download/{videoId}")
    public void download(@PathVariable("videoId") Long videoId, HttpServletResponse response)
    {
        String filePath = bballAiVideoService.getVideoFilePath(videoId);
        if (filePath == null)
        {
            try
            {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                response.getWriter().write("视频文件不存在");
            }
            catch (Exception ignored) {}
            return;
        }

        File file = new File(filePath);
        if (!file.exists())
        {
            try
            {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                response.getWriter().write("视频文件不存在");
            }
            catch (Exception ignored) {}
            return;
        }

        response.setContentType("video/mp4");
        response.setHeader("Content-Disposition", "attachment; filename=" + file.getName());
        response.setContentLengthLong(file.length());

        try (FileInputStream fis = new FileInputStream(file);
             OutputStream os = response.getOutputStream())
        {
            byte[] buffer = new byte[8192];
            int len;
            while ((len = fis.read(buffer)) != -1)
            {
                os.write(buffer, 0, len);
            }
            os.flush();
        }
        catch (Exception e)
        {
            log.error("视频[{}]下载失败: {}", videoId, e.getMessage());
        }
    }
}
