package hoop.ballshow.web.controller.scout;

import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.scout.domain.BballNbaStar;
import hoop.ballshow.scout.domain.BballScoutReport;
import hoop.ballshow.scout.service.IBballNbaStarService;
import hoop.ballshow.scout.service.IBballScoutReportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * 球探匹配Controller
 *
 * @author ballshow
 * @date 2026-03-15
 */
@RestController
@RequestMapping("/scout")
public class ScoutController extends BaseController
{
    @Autowired
    private IBballScoutReportService scoutReportService;

    @Autowired
    private IBballNbaStarService nbaStarService;

    /** 允许的图片格式 */
    private static final String IMAGE_EXT_REGEX = ".*\\.(jpg|jpeg|png)$";

    /** 图片最大 10MB */
    private static final long MAX_IMAGE_SIZE = 10 * 1024 * 1024;

    /**
     * 提交球探匹配任务
     */
    @PreAuthorize("@ss.hasPermi('scout:report:add')")
    @Log(title = "球探匹配", businessType = BusinessType.INSERT)
    @PostMapping("/match")
    public AjaxResult match(@RequestParam("image") MultipartFile image)
    {
        AjaxResult err = validateImage(image);
        if (err != null) return err;

        Long reportId = scoutReportService.submitScoutMatch(image);
        return AjaxResult.success("球探匹配任务已提交", reportId);
    }

    /**
     * 查询报告详情
     */
    @PreAuthorize("@ss.hasPermi('scout:report:query')")
    @GetMapping("/report/{reportId}")
    public AjaxResult getReport(@PathVariable Long reportId)
    {
        BballScoutReport report = scoutReportService.getReport(reportId);
        if (report == null)
        {
            return AjaxResult.error("报告不存在");
        }
        return AjaxResult.success(report);
    }

    /**
     * 查询报告历史（分页）
     */
    @PreAuthorize("@ss.hasPermi('scout:report:list')")
    @GetMapping("/reports")
    public TableDataInfo listReports(BballScoutReport query)
    {
        startPage();
        List<BballScoutReport> list = scoutReportService.listReports(query);
        return getDataTable(list);
    }

    /**
     * 批量删除报告（逻辑删除）
     */
    @PreAuthorize("@ss.hasPermi('scout:report:remove')")
    @Log(title = "球探报告", businessType = BusinessType.DELETE)
    @DeleteMapping("/report/{reportIds}")
    public AjaxResult deleteReport(@PathVariable Long[] reportIds)
    {
        return toAjax(scoutReportService.deleteReportByIds(reportIds));
    }

    /**
     * 球星列表（支持按位置筛选）
     */
    @PreAuthorize("@ss.hasPermi('scout:star:list')")
    @GetMapping("/stars")
    public TableDataInfo listStars(BballNbaStar query)
    {
        startPage();
        List<BballNbaStar> list = nbaStarService.listStars(query);
        return getDataTable(list);
    }

    /**
     * 球星详情
     */
    @PreAuthorize("@ss.hasPermi('scout:star:query')")
    @GetMapping("/star/{starId}")
    public AjaxResult getStar(@PathVariable Long starId)
    {
        BballNbaStar star = nbaStarService.getStarById(starId);
        if (star == null)
        {
            return AjaxResult.error("球星不存在");
        }
        return AjaxResult.success(star);
    }

    // ========== 私有方法 ==========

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
}
