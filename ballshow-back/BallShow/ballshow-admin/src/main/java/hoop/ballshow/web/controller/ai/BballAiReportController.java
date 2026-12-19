package hoop.ballshow.web.controller.ai;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.ai.domain.BballAiReport;
import hoop.ballshow.ai.service.IBballAiReportService;
import hoop.ballshow.common.core.page.TableDataInfo;

/**
 * AI球探报告Controller
 *
 * @author yuki
 * @date 2026-03-03
 */
@RestController
@RequestMapping("/basketball/ai-report")
public class BballAiReportController extends BaseController
{
    @Autowired
    private IBballAiReportService bballAiReportService;

    /**
     * 发起AI报告生成
     */
    @PreAuthorize("@ss.hasPermi('basketball:aireport:generate') && @ss.hasPermi('basketball:player:query') && @ss.hasPermi('basketball:stats:query')")
    @Log(title = "AI球探报告", businessType = BusinessType.INSERT)
    @PostMapping("/generate")
    public AjaxResult generate(@RequestParam Long playerId,
                               @RequestParam(defaultValue = "") String season,
                               @RequestParam(defaultValue = "0") String reportType)
    {
        Long reportId = bballAiReportService.generateReport(playerId, season, reportType);
        return success(reportId);
    }

    /**
     * 查询报告状态与内容（前端轮询用）
     */
    @PreAuthorize("@ss.hasPermi('basketball:aireport:query')")
    @GetMapping("/task/{reportId}")
    public AjaxResult getTask(@PathVariable("reportId") Long reportId)
    {
        return success(bballAiReportService.selectBballAiReportByReportId(reportId));
    }

    /**
     * 查询AI报告列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:aireport:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballAiReport bballAiReport)
    {
        startPage();
        List<BballAiReport> list = bballAiReportService.selectBballAiReportList(bballAiReport);
        return getDataTable(list);
    }

    /**
     * 删除AI报告
     */
    @PreAuthorize("@ss.hasPermi('basketball:aireport:remove')")
    @Log(title = "AI球探报告", businessType = BusinessType.DELETE)
    @DeleteMapping("/{reportIds}")
    public AjaxResult remove(@PathVariable Long[] reportIds)
    {
        return toAjax(bballAiReportService.deleteBballAiReportByReportIds(reportIds));
    }
}