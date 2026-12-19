package hoop.ballshow.web.controller.pose;

import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.pose.client.PoseApiClient;
import hoop.ballshow.pose.client.stgcn.PoseStgcnApiClient;
import hoop.ballshow.pose.domain.BballPoseTask;
import hoop.ballshow.pose.service.IBballPoseTaskService;
import hoop.ballshow.pose.vo.EnhancedAnalyzeVO;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.PoseDynamicsVO;
import hoop.ballshow.pose.vo.PoseMatchVO;
import hoop.ballshow.pose.vo.PoseShootingAnalyzeVO;
import hoop.ballshow.pose.vo.PoseShootingProfileRequest;
import hoop.ballshow.pose.vo.PoseShootingProfileVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;
import hoop.ballshow.pose.vo.stgcn.PoseStgcnAnalyzeVO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/pose")
public class PoseController extends BaseController
{
    private static final String IMAGE_EXT_REGEX = ".*\\.(jpg|jpeg|png)$";
    private static final String VIDEO_EXT_REGEX = ".*\\.(mp4|avi|mov)$";
    private static final long MAX_IMAGE_SIZE = 10 * 1024 * 1024;
    private static final long MAX_VIDEO_SIZE = 100 * 1024 * 1024;

    @Autowired
    private IBballPoseTaskService poseTaskService;

    @Autowired
    private PoseApiClient poseApiClient;
    @Autowired
    private hoop.ballshow.ai.assistant.graph.ShootingShare shootingShare;

    @Autowired
    private PoseStgcnApiClient poseStgcnApiClient;

    @PreAuthorize("@ss.hasPermi('pose:task:add')")
    @Log(title = "姿态分析", businessType = BusinessType.INSERT)
    @PostMapping("/analyze")
    public AjaxResult analyze(@RequestParam("image") MultipartFile image)
    {
        AjaxResult err = validateImage(image);
        if (err != null)
        {
            return err;
        }
        Long taskId = poseTaskService.submitAnalyzeTask(image);
        return AjaxResult.success("任务已提交", taskId);
    }

    @PreAuthorize("@ss.hasPermi('pose:match:add')")
    @Log(title = "姿态匹配", businessType = BusinessType.INSERT)
    @PostMapping("/match")
    public AjaxResult match(@RequestParam("image") MultipartFile image)
    {
        AjaxResult err = validateImage(image);
        if (err != null)
        {
            return err;
        }
        PoseMatchVO vo = poseTaskService.matchAndReturn(image);
        return AjaxResult.success(vo);
    }

    @PreAuthorize("@ss.hasPermi('pose:task:add')")
    @Log(title = "增强姿态分析", businessType = BusinessType.INSERT)
    @PostMapping("/analyze/enhanced")
    public AjaxResult analyzeEnhanced(@RequestParam("image") MultipartFile image)
    {
        AjaxResult err = validateImage(image);
        if (err != null)
        {
            return err;
        }
        Long taskId = poseTaskService.submitEnhancedTask(image);
        return AjaxResult.success("任务已提交", taskId);
    }

    @PreAuthorize("@ss.hasPermi('pose:task:add')")
    @Log(title = "视频姿态分析", businessType = BusinessType.INSERT)
    @PostMapping("/analyze/video")
    public AjaxResult analyzeVideo(@RequestParam("video") MultipartFile video)
    {
        AjaxResult err = validateVideo(video);
        if (err != null)
        {
            return err;
        }
        Long taskId = poseTaskService.submitVideoTask(video);
        return AjaxResult.success("任务已提交", taskId);
    }

    @PreAuthorize("@ss.hasPermi('pose:task:add')")
    @Log(title = "ST-GCN 单图分析", businessType = BusinessType.INSERT)
    @PostMapping("/analyze/stgcn")
    public AjaxResult analyzeStgcn(@RequestParam("image") MultipartFile image)
    {
        AjaxResult err = validateImage(image);
        if (err != null)
        {
            return err;
        }
        PoseStgcnAnalyzeVO vo = poseStgcnApiClient.analyzeImage(readMultipartBytes(image));
        return AjaxResult.success(vo);
    }

    @PreAuthorize("@ss.hasPermi('pose:task:add')")
    @Log(title = "ST-GCN 视频分析", businessType = BusinessType.INSERT)
    @PostMapping("/analyze/stgcn/video")
    public AjaxResult analyzeStgcnVideo(@RequestParam("video") MultipartFile video)
    {
        AjaxResult err = validateVideo(video);
        if (err != null)
        {
            return err;
        }
        PoseStgcnAnalyzeVO vo = poseStgcnApiClient.analyzeVideo(readMultipartBytes(video));
        return AjaxResult.success(vo);
    }

    @PreAuthorize("@ss.hasPermi('pose:task:add')")
    @Log(title = "姿态动力学分析", businessType = BusinessType.INSERT)
    @PostMapping("/dynamics")
    public AjaxResult analyzeDynamics(@RequestParam("video") MultipartFile video)
    {
        AjaxResult err = validateVideo(video);
        if (err != null)
        {
            return err;
        }
        PoseDynamicsVO vo = poseApiClient.analyzeDynamics(readMultipartBytes(video));
        return AjaxResult.success(vo);
    }

    @PreAuthorize("@ss.hasPermi('pose:task:add')")
    @Log(title = "投篮对标分析", businessType = BusinessType.INSERT)
    @PostMapping("/shooting/analyze")
    public AjaxResult analyzeShooting(
        @RequestParam("video") MultipartFile video,
        @RequestParam(value = "templateName", required = false) String templateName
    )
    {
        AjaxResult err = validateVideo(video);
        if (err != null)
        {
            return err;
        }
        PoseShootingAnalyzeVO vo = poseApiClient.analyzeShooting(readMultipartBytes(video), templateName);
        if (!poseApiClient.isMockMode()) shootingShare.remember(getUserId(), vo);
        return AjaxResult.success(vo);
    }

    @PreAuthorize("@ss.hasPermi('pose:task:add')")
    @Log(title = "投篮画像分析", businessType = BusinessType.INSERT)
    @PostMapping("/shooting/profile")
    public AjaxResult shootingProfile(@RequestBody PoseShootingProfileRequest body)
    {
        if (body == null || body.getRecords() == null || body.getRecords().isEmpty())
        {
            return AjaxResult.error("records 不能为空");
        }
        PoseShootingProfileVO vo = poseApiClient.buildShootingProfile(body);
        return AjaxResult.success(vo);
    }

    @PreAuthorize("@ss.hasPermi('pose:task:query')")
    @GetMapping("/task/{taskId}")
    public AjaxResult getTask(@PathVariable Long taskId)
    {
        BballPoseTask task = poseTaskService.getTaskById(taskId);
        if (task == null)
        {
            return AjaxResult.error("任务不存在");
        }
        if (!"1".equals(task.getStatus()))
        {
            return AjaxResult.success(task);
        }
        return AjaxResult.success(getTypedResult(task));
    }

    @PreAuthorize("@ss.hasPermi('pose:task:list')")
    @GetMapping("/history")
    public TableDataInfo history(BballPoseTask query)
    {
        startPage();
        List<BballPoseTask> list = poseTaskService.listHistory(query);
        return getDataTable(list);
    }

    @PreAuthorize("@ss.hasPermi('pose:task:remove')")
    @Log(title = "姿态分析", businessType = BusinessType.DELETE)
    @DeleteMapping("/task/{taskIds}")
    public AjaxResult deleteTask(@PathVariable Long[] taskIds)
    {
        return toAjax(poseTaskService.deleteTaskByIds(taskIds));
    }

    private Object getTypedResult(BballPoseTask task)
    {
        Long taskId = task.getTaskId();
        String taskType = task.getTaskType();
        if ("analyze".equals(taskType))
        {
            PoseAnalyzeVO vo = poseTaskService.getAnalyzeResult(taskId);
            return vo != null ? vo : task;
        }
        if ("match".equals(taskType))
        {
            PoseMatchVO vo = poseTaskService.getMatchResult(taskId);
            return vo != null ? vo : task;
        }
        if ("enhanced".equals(taskType))
        {
            EnhancedAnalyzeVO vo = poseTaskService.getEnhancedResult(taskId);
            return vo != null ? vo : task;
        }
        if ("video".equals(taskType))
        {
            VideoAnalyzeVO vo = poseTaskService.getVideoResult(taskId);
            return vo != null ? vo : task;
        }
        return task;
    }

    private byte[] readMultipartBytes(MultipartFile file)
    {
        try
        {
            return file.getBytes();
        }
        catch (IOException e)
        {
            throw new RuntimeException("读取上传文件失败: " + e.getMessage(), e);
        }
    }

    private AjaxResult validateImage(MultipartFile image)
    {
        if (image == null || image.isEmpty())
        {
            return AjaxResult.error("请上传图片文件");
        }
        String name = image.getOriginalFilename();
        if (name == null || !name.toLowerCase().matches(IMAGE_EXT_REGEX))
        {
            return AjaxResult.error("只支持 jpg/jpeg/png 格式图片");
        }
        if (image.getSize() > MAX_IMAGE_SIZE)
        {
            return AjaxResult.error("图片大小不能超过10MB");
        }
        return null;
    }

    private AjaxResult validateVideo(MultipartFile video)
    {
        if (video == null || video.isEmpty())
        {
            return AjaxResult.error("请上传视频文件");
        }
        String name = video.getOriginalFilename();
        if (name == null || !name.toLowerCase().matches(VIDEO_EXT_REGEX))
        {
            return AjaxResult.error("只支持 mp4/avi/mov 格式视频");
        }
        if (video.getSize() > MAX_VIDEO_SIZE)
        {
            return AjaxResult.error("视频大小不能超过100MB");
        }
        return null;
    }
}
