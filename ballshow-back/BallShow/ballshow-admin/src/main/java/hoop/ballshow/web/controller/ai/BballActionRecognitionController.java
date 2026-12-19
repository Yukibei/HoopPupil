package hoop.ballshow.web.controller.ai;

import hoop.ballshow.ai.action.client.ActionRecognitionApiClient;
import hoop.ballshow.ai.action.vo.ActionClassifyVO;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;

/**
 * PP-TSM 篮球动作识别 Controller
 * <p>
 * 提供视频上传→动作分类接口，支持 7 类篮球动作识别
 * （三分球/两分球/扣篮/罚球/跳球/盖帽/抢断）。
 *
 * @author ballshow
 */
@RestController
@RequestMapping("/basketball/action")
public class BballActionRecognitionController extends BaseController
{
    private static final Logger log = LoggerFactory.getLogger(BballActionRecognitionController.class);

    @Autowired
    private ActionRecognitionApiClient actionClient;

    @Value("${ballshow.profile}")
    private String uploadPath;

    /**
     * 动作识别模块健康检查
     */
    @GetMapping("/health")
    public AjaxResult health()
    {
        boolean available = actionClient.isAvailable();
        return AjaxResult.success("动作识别模块" + (available ? "可用" : "不可用"), available);
    }

    /**
     * 上传视频进行篮球动作分类
     *
     * @param file      视频文件（mp4/avi/mov/mkv）
     * @param clipStart 分析起始时间（秒），默认 0
     * @param clipEnd   分析结束时间（秒），默认 -1 表示到结尾
     */
    @PostMapping("/classify")
    public AjaxResult classify(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "clipStart", required = false, defaultValue = "0") double clipStart,
            @RequestParam(value = "clipEnd", required = false, defaultValue = "-1") double clipEnd)
    {
        if (file == null || file.isEmpty())
        {
            return AjaxResult.error("请上传视频文件");
        }
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || !originalFilename.toLowerCase().matches(".*\\.(mp4|avi|mov|mkv|webm)$"))
        {
            return AjaxResult.error("只支持 mp4/avi/mov/mkv/webm 格式视频");
        }
        if (file.getSize() > 200 * 1024 * 1024)
        {
            return AjaxResult.error("视频大小不能超过200MB");
        }

        File tempFile = null;
        try
        {
            tempFile = File.createTempFile("action_", originalFilename.substring(originalFilename.lastIndexOf('.')));
            file.transferTo(tempFile);

            ActionClassifyVO result = actionClient.classifyVideo(tempFile, clipStart, clipEnd);
            return AjaxResult.success(result);
        }
        catch (IOException e)
        {
            log.error("动作识别临时文件处理失败: {}", e.getMessage());
            return AjaxResult.error("文件处理失败: " + e.getMessage());
        }
        catch (RuntimeException e)
        {
            log.error("动作识别 API 调用失败: {}", e.getMessage());
            return AjaxResult.error("动作识别失败: " + e.getMessage());
        }
        finally
        {
            if (tempFile != null && tempFile.exists())
            {
                tempFile.delete();
            }
        }
    }
}
