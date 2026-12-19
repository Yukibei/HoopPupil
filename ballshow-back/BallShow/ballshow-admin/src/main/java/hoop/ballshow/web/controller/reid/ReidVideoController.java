package hoop.ballshow.web.controller.reid;

import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.reid.domain.BballReidVideoTask;
import hoop.ballshow.reid.service.IBballReidVideoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

/**
 * 视频流ReID检索Controller
 *
 * @author ballshow
 * @date 2026-03-09
 */
@RestController
@RequestMapping("/reid/video")
public class ReidVideoController extends BaseController
{
    @Autowired
    private IBballReidVideoService videoService;

    /**
     * 提交视频检索任务
     */
    @Log(title = "视频检索", businessType = BusinessType.INSERT)
    @PreAuthorize("@ss.hasPermi('reid:video:submit')")
    @PostMapping("/submit")
    public AjaxResult submit(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "frameInterval", defaultValue = "30") Integer frameInterval)
    {
        if (file.isEmpty())
        {
            return AjaxResult.error("请上传视频文件");
        }

        // 校验文件类型
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null ||
                !originalFilename.toLowerCase().matches(".*\\.(mp4|avi|mov|mkv)$"))
        {
            return AjaxResult.error("只支持 mp4/avi/mov/mkv 格式视频");
        }

        // 校验文件大小（100MB）
        if (file.getSize() > 100 * 1024 * 1024)
        {
            return AjaxResult.error("视频大小不能超过100MB");
        }

        Long taskId = videoService.submitVideoTask(file, frameInterval);
        return AjaxResult.success("视频检索任务已提交", taskId);
    }

    /**
     * 查询任务状态
     */
    @PreAuthorize("@ss.hasPermi('reid:video:submit')")
    @GetMapping("/task/{taskId}")
    public AjaxResult getTask(@PathVariable Long taskId)
    {
        BballReidVideoTask task = videoService.getTaskStatus(taskId);
        if (task == null)
        {
            return AjaxResult.error("任务不存在");
        }
        return AjaxResult.success(task);
    }

    /**
     * 查询我的视频检索历史
     */
    @PreAuthorize("@ss.hasPermi('reid:video:submit')")
    @GetMapping("/history")
    public TableDataInfo history(BballReidVideoTask query)
    {
        startPage();
        List<BballReidVideoTask> list = videoService.getTaskHistory(query);
        return getDataTable(list);
    }

    /**
     * 获取时间线结果
     */
    @PreAuthorize("@ss.hasPermi('reid:video:submit')")
    @GetMapping("/task/{taskId}/timeline")
    public AjaxResult timeline(@PathVariable Long taskId)
    {
        Map<String, Object> data = videoService.getTimeline(taskId);
        return AjaxResult.success(data);
    }

    /**
     * 删除视频检索任务
     */
    @Log(title = "视频检索", businessType = BusinessType.DELETE)
    @PreAuthorize("@ss.hasPermi('reid:video:submit')")
    @DeleteMapping("/task/{taskIds}")
    public AjaxResult remove(@PathVariable Long[] taskIds)
    {
        return toAjax(videoService.deleteVideoTaskByIds(taskIds));
    }
}
