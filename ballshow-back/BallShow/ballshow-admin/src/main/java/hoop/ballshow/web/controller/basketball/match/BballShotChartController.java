package hoop.ballshow.web.controller.basketball.match;

import java.util.List;
import java.util.Map;
import javax.servlet.http.HttpServletResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.basketball.match.domain.BballShotChart;
import hoop.ballshow.basketball.match.service.IBballShotChartService;
import hoop.ballshow.basketball.match.vo.HeatmapVO;
import hoop.ballshow.basketball.service.impl.BasketballDataFallbackService;
import hoop.ballshow.basketball.service.impl.BasketballModuleRealtimeService;
import hoop.ballshow.common.utils.poi.ExcelUtil;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.web.controller.basketball.support.BasketballRealtimeResponseSupport;

/**
 * 投篮热区Controller
 *
 * @author yuki
 * @date 2026-03-03
 */
@RestController
@RequestMapping("/basketball/shot-chart")
public class BballShotChartController extends BaseController
{
    @Autowired
    private IBballShotChartService bballShotChartService;

    @Autowired
    private BasketballModuleRealtimeService basketballModuleRealtimeService;

    @Autowired
    private BasketballDataFallbackService basketballDataFallbackService;

    @Autowired
    private BasketballRealtimeResponseSupport basketballRealtimeResponseSupport;

    /**
     * 查询投篮热区列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:shotchart:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballShotChart bballShotChart)
    {
        basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        startPage();
        List<BballShotChart> list = bballShotChartService.selectBballShotChartList(bballShotChart);
        return getDataTable(list);
    }

    /**
     * 查询球员各区域汇总数据（前端热力图渲染用，不分页）
     * 示例：GET /basketball/shot-chart/zone-summary?playerId=100&season=2025-2026
     */
    @PreAuthorize("@ss.hasPermi('basketball:shotchart:query')")
    @GetMapping("/zone-summary")
    public AjaxResult zoneSummary(BballShotChart bballShotChart)
    {
        Map<String, Object> syncMeta = basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        return basketballRealtimeResponseSupport.appendSyncMeta(
                success(bballShotChartService.selectZoneSummary(bballShotChart)),
                syncMeta
        );
    }

    /**
     * 【阶段五新增】获取热力图聚合数据
     * 返回各区域命中率 + 区域坐标 + 分类汇总统计
     *
     * @param playerId 球员ID（必填）
     * @param season   赛季（可选）
     * @param matchId  比赛ID（可选）
     * @param teamId   球队ID（可选）
     */
    @PreAuthorize("@ss.hasPermi('basketball:shotchart:list')")
    @GetMapping("/heatmap")
    public AjaxResult heatmap(
            @RequestParam("playerId") Long playerId,
            @RequestParam(value = "season", required = false) String season,
            @RequestParam(value = "matchId", required = false) Long matchId,
            @RequestParam(value = "teamId", required = false) Long teamId)
    {
        if (playerId == null)
        {
            return AjaxResult.error("playerId不能为空");
        }
        Map<String, Object> syncMeta = basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        try
        {
            HeatmapVO heatmapVO = bballShotChartService.selectHeatmapData(playerId, season, matchId, teamId);
            if (basketballRealtimeResponseSupport.hasHeatmapData(heatmapVO))
            {
                return basketballRealtimeResponseSupport.appendSyncMeta(success(heatmapVO), syncMeta);
            }
        }
        catch (Exception exception)
        {
            if (basketballRealtimeResponseSupport.isInvalidHeatmapRequest(exception))
            {
                return AjaxResult.error(basketballRealtimeResponseSupport.extractMessage(exception));
            }
        }

        return basketballRealtimeResponseSupport.appendSourceMeta(
                success(basketballDataFallbackService.buildFallbackHeatmap(playerId, season)),
                "simulated",
                basketballRealtimeResponseSupport.buildSimulatedNote(
                        "真实投篮热图暂不可用，当前展示模拟热区样本",
                        basketballRealtimeResponseSupport.readText(syncMeta, "note")
                ),
                basketballRealtimeResponseSupport.readText(syncMeta, "syncedAt"),
                basketballRealtimeResponseSupport.readWarnings(syncMeta, "warnings")
        );
    }

    /**
     * 导出投篮热区列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:shotchart:export')")
    @Log(title = "投篮热区", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(HttpServletResponse response, BballShotChart bballShotChart)
    {
        List<BballShotChart> list = bballShotChartService.selectBballShotChartList(bballShotChart);
        ExcelUtil<BballShotChart> util = new ExcelUtil<BballShotChart>(BballShotChart.class);
        util.exportExcel(response, list, "投篮热区数据");
    }

    /**
     * 获取投篮热区详细信息
     */
    @PreAuthorize("@ss.hasPermi('basketball:shotchart:query')")
    @GetMapping(value = "/{shotId}")
    public AjaxResult getInfo(@PathVariable("shotId") Long shotId)
    {
        Map<String, Object> syncMeta = basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        return basketballRealtimeResponseSupport.appendSyncMeta(
                success(bballShotChartService.selectBballShotChartByShotId(shotId)),
                syncMeta
        );
    }

    /**
     * 新增投篮热区（单条）
     */
    @PreAuthorize("@ss.hasPermi('basketball:shotchart:add')")
    @Log(title = "投篮热区", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballShotChart bballShotChart)
    {
        return toAjax(bballShotChartService.insertBballShotChart(bballShotChart));
    }

    /**
     * 批量新增投篮热区（一场比赛录入多个区域）
     * 请求体示例：[{"playerId":100,"matchId":100,"season":"2025-2026","zoneCode":"paint","fgMade":5,"fgAttempted":8}, ...]
     */
    @PreAuthorize("@ss.hasPermi('basketball:shotchart:add')")
    @Log(title = "投篮热区批量录入", businessType = BusinessType.INSERT)
    @PostMapping("/batch")
    public AjaxResult batchAdd(@RequestBody List<BballShotChart> list)
    {
        return toAjax(bballShotChartService.batchInsertBballShotChart(list));
    }

    /**
     * 修改投篮热区
     */
    @PreAuthorize("@ss.hasPermi('basketball:shotchart:edit')")
    @Log(title = "投篮热区", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult edit(@RequestBody BballShotChart bballShotChart)
    {
        return toAjax(bballShotChartService.updateBballShotChart(bballShotChart));
    }

    /**
     * 删除投篮热区
     */
    @PreAuthorize("@ss.hasPermi('basketball:shotchart:remove')")
    @Log(title = "投篮热区", businessType = BusinessType.DELETE)
    @DeleteMapping("/{shotIds}")
    public AjaxResult remove(@PathVariable Long[] shotIds)
    {
        return toAjax(bballShotChartService.deleteBballShotChartByShotIds(shotIds));
    }
}
