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
import hoop.ballshow.basketball.match.domain.BballPlayerStats;
import hoop.ballshow.basketball.match.service.IBballPlayerStatsService;
import hoop.ballshow.basketball.service.impl.BasketballDataFallbackService;
import hoop.ballshow.basketball.service.impl.BasketballModuleRealtimeService;
import hoop.ballshow.common.utils.poi.ExcelUtil;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.web.controller.basketball.support.BasketballRealtimeResponseSupport;

/**
 * 球员技术统计Controller
 *
 * @author yuki
 * @date 2026-03-03
 */
@RestController
@RequestMapping("/basketball/stats")
public class BballPlayerStatsController extends BaseController
{
    @Autowired
    private IBballPlayerStatsService bballPlayerStatsService;

    @Autowired
    private BasketballModuleRealtimeService basketballModuleRealtimeService;

    @Autowired
    private BasketballDataFallbackService basketballDataFallbackService;

    @Autowired
    private BasketballRealtimeResponseSupport basketballRealtimeResponseSupport;

    /**
     * 查询球员技术统计列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:stats:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballPlayerStats bballPlayerStats,
                              @RequestParam(defaultValue = "false") boolean unassignedMatch)
    {
        basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        bballPlayerStats.getParams().put("unassignedMatch", unassignedMatch);
        startPage();
        List<BballPlayerStats> list = bballPlayerStatsService.selectBballPlayerStatsList(bballPlayerStats);
        return getDataTable(list);
    }

    /**
     * 查询实时排行榜快照
     */
    @PreAuthorize("@ss.hasPermi('basketball:stats:list')")
    @GetMapping("/leaderboard")
    public AjaxResult leaderboard(@RequestParam(value = "topLimit", required = false) Integer topLimit)
    {
        Map<String, Object> syncMeta = basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        Map<String, Object> snapshot = bballPlayerStatsService.selectLeaderboardSnapshot(topLimit);
        if (basketballRealtimeResponseSupport.hasLeaderboardData(snapshot))
        {
            return basketballRealtimeResponseSupport.appendSyncMeta(success(snapshot), syncMeta);
        }

        return basketballRealtimeResponseSupport.appendSourceMeta(
                success(basketballDataFallbackService.buildFallbackLeaderboardSnapshot(topLimit)),
                "simulated",
                basketballRealtimeResponseSupport.buildSimulatedNote(
                        "实时排行榜暂不可用，当前展示模拟榜单样本",
                        basketballRealtimeResponseSupport.readText(syncMeta, "note")
                ),
                basketballRealtimeResponseSupport.readText(syncMeta, "syncedAt"),
                basketballRealtimeResponseSupport.readWarnings(syncMeta, "warnings")
        );
    }

    /**
     * 导出球员技术统计列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:stats:export')")
    @Log(title = "球员技术统计", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(HttpServletResponse response, BballPlayerStats bballPlayerStats)
    {
        List<BballPlayerStats> list = bballPlayerStatsService.selectBballPlayerStatsList(bballPlayerStats);
        ExcelUtil<BballPlayerStats> util = new ExcelUtil<BballPlayerStats>(BballPlayerStats.class);
        util.exportExcel(response, list, "球员技术统计数据");
    }

    /**
     * 获取球员技术统计详细信息
     */
    @PreAuthorize("@ss.hasPermi('basketball:stats:query')")
    @GetMapping(value = "/{statId}")
    public AjaxResult getInfo(@PathVariable("statId") Long statId)
    {
        Map<String, Object> syncMeta = basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        return basketballRealtimeResponseSupport.appendSyncMeta(
                success(bballPlayerStatsService.selectBballPlayerStatsByStatId(statId)),
                syncMeta
        );
    }

    /**
     * 新增球员技术统计
     */
    @PreAuthorize("@ss.hasPermi('basketball:stats:add')")
    @Log(title = "球员技术统计", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballPlayerStats bballPlayerStats)
    {
        return toAjax(bballPlayerStatsService.insertBballPlayerStats(bballPlayerStats));
    }

    /**
     * 修改球员技术统计
     */
    @PreAuthorize("@ss.hasPermi('basketball:stats:edit')")
    @Log(title = "球员技术统计", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult edit(@RequestBody BballPlayerStats bballPlayerStats)
    {
        return toAjax(bballPlayerStatsService.updateBballPlayerStats(bballPlayerStats));
    }

    /**
     * 删除球员技术统计
     */
    @PreAuthorize("@ss.hasPermi('basketball:stats:remove')")
    @Log(title = "球员技术统计", businessType = BusinessType.DELETE)
    @DeleteMapping("/{statIds}")
    public AjaxResult remove(@PathVariable Long[] statIds)
    {
        return toAjax(bballPlayerStatsService.deleteBballPlayerStatsByStatIds(statIds));
    }

    /**
     * 查询球员赛季场均数据
     */
    @PreAuthorize("@ss.hasPermi('basketball:stats:query')")
    @GetMapping("/season-avg/{playerId}")
    public AjaxResult seasonAvg(@PathVariable("playerId") Long playerId)
    {
        Map<String, Object> syncMeta = basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        List<?> seasonAverages = bballPlayerStatsService.selectSeasonAvgByPlayerId(playerId);
        if (basketballRealtimeResponseSupport.hasSeasonAverages(seasonAverages))
        {
            return basketballRealtimeResponseSupport.appendSyncMeta(success(seasonAverages), syncMeta);
        }

        return basketballRealtimeResponseSupport.appendSourceMeta(
                success(basketballDataFallbackService.buildFallbackSeasonAverages(playerId)),
                "simulated",
                basketballRealtimeResponseSupport.buildSimulatedNote(
                        "球员赛季均值暂不可用，当前展示模拟样本",
                        basketballRealtimeResponseSupport.readText(syncMeta, "note")
                ),
                basketballRealtimeResponseSupport.readText(syncMeta, "syncedAt"),
                basketballRealtimeResponseSupport.readWarnings(syncMeta, "warnings")
        );
    }
}
