package hoop.ballshow.web.controller.reid;

import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.reid.client.ReidApiClient;
import hoop.ballshow.reid.domain.BballReidTask;
import hoop.ballshow.reid.service.IBballReidTaskService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * ReID球员检索Controller
 *
 * @author ballshow
 * @date 2026-03-03
 */
@RestController
@RequestMapping("/reid")
public class ReidController extends BaseController
{
    @Autowired
    private IBballReidTaskService reidTaskService;

    @Autowired
    private ReidApiClient reidApiClient;

    /**
     * 提交ReID检索任务
     * 上传一张球员图片，异步执行检索，立即返回taskId
     */
    @Log(title = "ReID检索", businessType = BusinessType.INSERT)
    @PostMapping("/query")
    public AjaxResult query(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "topK", defaultValue = "10") Integer topK,
            @RequestParam(value = "matchId", required = false) Long matchId)
    {
        if (file.isEmpty())
        {
            return AjaxResult.error("请上传图片文件");
        }

        // 校验文件类型
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null ||
                !originalFilename.toLowerCase().matches(".*\\.(jpg|jpeg|png)$"))
        {
            return AjaxResult.error("只支持 jpg/jpeg/png 格式图片");
        }

        // 校验文件大小（5MB）
        if (file.getSize() > 5 * 1024 * 1024)
        {
            return AjaxResult.error("图片大小不能超过5MB");
        }

        Long taskId = reidTaskService.submitTask(file, topK, matchId);
        return AjaxResult.success("检索任务已提交", taskId);
    }

    /**
     * 查询检索任务状态和结果
     * 前端轮询此接口，status=1时表示完成
     */
    @GetMapping("/task/{taskId}")
    public AjaxResult getTask(@PathVariable Long taskId)
    {
        BballReidTask task = reidTaskService.getTaskById(taskId);
        if (task == null)
        {
            return AjaxResult.error("任务不存在");
        }
        return AjaxResult.success(task);
    }

    @PostMapping("/explain")
    public AjaxResult explain(
        @RequestParam("file") MultipartFile file,
        @RequestParam(value = "method", required = false) String method,
        @RequestParam(value = "layer", required = false) Integer layer,
        @RequestParam(value = "head", required = false) Integer head,
        @RequestParam(value = "alpha", required = false) Double alpha
    )
    {
        if (file == null || file.isEmpty())
        {
            return AjaxResult.error("请上传用于 explain 的图片");
        }

        try
        {
            return AjaxResult.success(
                reidApiClient.explain(
                    file.getBytes(),
                    file.getOriginalFilename(),
                    method,
                    layer,
                    head,
                    alpha
                )
            );
        }
        catch (Exception e)
        {
            return AjaxResult.error(e.getMessage());
        }
    }

    @PostMapping("/explain/compare")
    public AjaxResult explainCompare(
        @RequestParam("left_file") MultipartFile leftFile,
        @RequestParam("right_file") MultipartFile rightFile,
        @RequestParam(value = "method", required = false) String method,
        @RequestParam(value = "layer", required = false) Integer layer,
        @RequestParam(value = "head", required = false) Integer head,
        @RequestParam(value = "alpha", required = false) Double alpha
    )
    {
        if (leftFile == null || leftFile.isEmpty() || rightFile == null || rightFile.isEmpty())
        {
            return AjaxResult.error("请上传两张用于对比的图片");
        }

        try
        {
            return AjaxResult.success(
                reidApiClient.explainCompare(
                    leftFile.getBytes(),
                    leftFile.getOriginalFilename(),
                    rightFile.getBytes(),
                    rightFile.getOriginalFilename(),
                    method,
                    layer,
                    head,
                    alpha
                )
            );
        }
        catch (Exception e)
        {
            return AjaxResult.error(e.getMessage());
        }
    }

    @GetMapping("/explain/image/{filename}")
    public ResponseEntity<byte[]> getExplainImage(@PathVariable String filename)
    {
        try
        {
            ResponseEntity<byte[]> response = reidApiClient.fetchExplainImage(filename);
            MediaType contentType = response.getHeaders().getContentType();
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(contentType == null ? MediaType.IMAGE_JPEG : contentType);
            byte[] body = response.getBody() == null ? new byte[0] : response.getBody();
            return new ResponseEntity<>(body, headers, response.getStatusCode());
        }
        catch (Exception e)
        {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(new byte[0]);
        }
    }

    /**
     * 我的历史检索记录
     */
    @GetMapping("/history")
    public TableDataInfo history(BballReidTask query)
    {
        startPage();
        List<BballReidTask> list = reidTaskService.getTaskHistory(query);
        return getDataTable(list);
    }

    /**
     * 删除检索记录
     */
    @Log(title = "ReID检索", businessType = BusinessType.DELETE)
    @DeleteMapping("/task/{taskIds}")
    public AjaxResult deleteTask(@PathVariable Long[] taskIds)
    {
        return toAjax(reidTaskService.deleteTaskByIds(taskIds));
    }
}
