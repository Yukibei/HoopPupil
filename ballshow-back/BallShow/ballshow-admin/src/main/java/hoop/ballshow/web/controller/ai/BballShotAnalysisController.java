package hoop.ballshow.web.controller.ai;

import hoop.ballshow.ai.shot.domain.BballShotAnalysisTask;
import hoop.ballshow.ai.shot.domain.BballShotEvent;
import hoop.ballshow.ai.shot.service.IBballShotAnalysisService;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * 投篮热力图 AI 分析 Controller
 *
 * @author ballshow
 */
@RestController
@RequestMapping("/basketball/shot-analysis")
public class BballShotAnalysisController extends BaseController
{
    @Autowired
    private IBballShotAnalysisService shotAnalysisService;

    @PreAuthorize("@ss.hasPermi('basketball:shotchart:add')")
    @Log(title = "投篮AI分析", businessType = BusinessType.INSERT)
    @PostMapping("/create")
    public AjaxResult create(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "matchId", required = false) Long matchId,
            @RequestParam(value = "season", required = false) String season,
            @RequestParam(value = "frameInterval", required = false) Integer frameInterval)
    {
        if (file == null || file.isEmpty())
        {
            return AjaxResult.error("请上传视频文件");
        }
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || !originalFilename.toLowerCase().matches(".*\\.(mp4|avi|mov|mkv)$"))
        {
            return AjaxResult.error("只支持 mp4/avi/mov/mkv 格式视频");
        }
        if (file.getSize() > 200 * 1024 * 1024)
        {
            return AjaxResult.error("视频大小不能超过200MB");
        }
        Long taskId = shotAnalysisService.createTask(file, matchId, season, frameInterval);
        return AjaxResult.success("任务已提交", taskId);
    }

    @PreAuthorize("@ss.hasPermi('basketball:shotchart:query')")
    @GetMapping("/status/{taskId}")
    public AjaxResult status(@PathVariable Long taskId)
    {
        return AjaxResult.success(shotAnalysisService.getTaskStatus(taskId));
    }

    @PreAuthorize("@ss.hasPermi('basketball:shotchart:query')")
    @GetMapping("/events/{taskId}")
    public AjaxResult events(@PathVariable Long taskId)
    {
        return AjaxResult.success(shotAnalysisService.getEvents(taskId));
    }

    @PreAuthorize("@ss.hasPermi('basketball:shotchart:edit')")
    @Log(title = "投篮AI标注", businessType = BusinessType.UPDATE)
    @PutMapping("/annotate")
    public AjaxResult annotate(@RequestBody AnnotateReq req)
    {
        if (req == null || req.getTaskId() == null)
        {
            return AjaxResult.error("taskId 不能为空");
        }
        return toAjax(shotAnalysisService.annotate(req.getTaskId(), req.getEvents()));
    }

    @PreAuthorize("@ss.hasPermi('basketball:shotchart:edit')")
    @Log(title = "投篮AI确认", businessType = BusinessType.UPDATE)
    @PostMapping("/confirm/{taskId}")
    public AjaxResult confirm(@PathVariable Long taskId)
    {
        return toAjax(shotAnalysisService.confirm(taskId));
    }

    @PreAuthorize("@ss.hasPermi('basketball:shotchart:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballShotAnalysisTask query)
    {
        startPage();
        List<BballShotAnalysisTask> list = shotAnalysisService.listMyTasks(query);
        return getDataTable(list);
    }

    @PreAuthorize("@ss.hasPermi('basketball:shotchart:remove')")
    @Log(title = "投篮AI分析", businessType = BusinessType.DELETE)
    @DeleteMapping("/{taskIds}")
    public AjaxResult remove(@PathVariable Long[] taskIds)
    {
        return toAjax(shotAnalysisService.deleteTaskByIds(taskIds));
    }

    public static class AnnotateReq
    {
        private Long taskId;
        private List<BballShotEvent> events;

        public Long getTaskId() { return taskId; }
        public void setTaskId(Long taskId) { this.taskId = taskId; }
        public List<BballShotEvent> getEvents() { return events; }
        public void setEvents(List<BballShotEvent> events) { this.events = events; }
    }
}
