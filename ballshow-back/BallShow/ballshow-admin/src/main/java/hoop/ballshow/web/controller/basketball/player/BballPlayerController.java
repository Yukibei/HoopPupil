package hoop.ballshow.web.controller.basketball.player;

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
import hoop.ballshow.basketball.player.domain.BballPlayer;
import hoop.ballshow.basketball.player.service.IBballPlayerService;
import hoop.ballshow.basketball.service.impl.BasketballModuleRealtimeService;
import hoop.ballshow.basketball.service.impl.BasketballRealtimeDataService;
import hoop.ballshow.basketball.service.impl.NbaExternalSyncService;
import hoop.ballshow.web.controller.basketball.support.BasketballRealtimeResponseSupport;
import hoop.ballshow.common.utils.poi.ExcelUtil;
import hoop.ballshow.common.core.page.TableDataInfo;

/**
 * 球员管理Controller
 *
 * @author yuki
 * @date 2026-03-03
 */
@RestController
@RequestMapping("/basketball/player")
public class BballPlayerController extends BaseController
{
    @Autowired
    private IBballPlayerService bballPlayerService;

    @Autowired
    private NbaExternalSyncService nbaExternalSyncService;

    @Autowired
    private BasketballRealtimeDataService basketballRealtimeDataService;

    @Autowired
    private BasketballModuleRealtimeService basketballModuleRealtimeService;

    @Autowired
    private BasketballRealtimeResponseSupport basketballRealtimeResponseSupport;

    /**
     * 查询球员管理列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:player:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballPlayer bballPlayer)
    {
        basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        startPage();
        List<BballPlayer> list = bballPlayerService.selectBballPlayerList(bballPlayer);
        return getDataTable(list);
    }

    /**
     * 导出球员管理列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:player:export')")
    @Log(title = "球员管理", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(HttpServletResponse response, BballPlayer bballPlayer)
    {
        List<BballPlayer> list = bballPlayerService.selectBballPlayerList(bballPlayer);
        ExcelUtil<BballPlayer> util = new ExcelUtil<BballPlayer>(BballPlayer.class);
        util.exportExcel(response, list, "球员管理数据");
    }

    /**
     * 获取球员管理详细信息
     */
    @PreAuthorize("@ss.hasPermi('basketball:player:query')")
    @GetMapping(value = "/{playerId}")
    public AjaxResult getInfo(@PathVariable("playerId") Long playerId)
    {
        Map<String, Object> syncMeta = basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        return basketballRealtimeResponseSupport.appendSyncMeta(
                success(bballPlayerService.selectBballPlayerByPlayerId(playerId)),
                syncMeta
        );
    }

    /**
     * 同步球员球队归属（基于 balldontlie 外部数据源）
     */
    @PreAuthorize("@ss.hasPermi('basketball:player:edit')")
    @Log(title = "球员管理", businessType = BusinessType.UPDATE)
    @PostMapping("/sync-team-links")
    public AjaxResult syncTeamLinks()
    {
        return AjaxResult.success("外部NBA主数据同步完成", nbaExternalSyncService.syncAll());
    }

    /**
     * 查询篮球主数据新鲜度（用于移动端展示实时性）
     */
    @PreAuthorize("@ss.hasPermi('basketball:player:list')")
    @GetMapping("/data-freshness")
    public AjaxResult dataFreshness(@RequestParam(value = "staleHours", required = false) Integer staleHours)
    {
        return success(basketballRealtimeDataService.queryFreshness(staleHours));
    }

    /**
     * 按需触发篮球主数据同步（默认仅在数据过期时同步）
     */
    @PreAuthorize("@ss.hasPermi('basketball:player:list')")
    @PostMapping("/sync-realtime")
    public AjaxResult syncRealtime(
            @RequestParam(value = "staleHours", required = false) Integer staleHours,
            @RequestParam(value = "force", required = false, defaultValue = "false") boolean force)
    {
        return AjaxResult.success("实时同步流程已执行", basketballModuleRealtimeService.ensureRealtimeModuleData(staleHours, force));
    }

    /**
     * 新增球员管理
     */
    @PreAuthorize("@ss.hasPermi('basketball:player:add')")
    @Log(title = "球员管理", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballPlayer bballPlayer)
    {
        return toAjax(bballPlayerService.insertBballPlayer(bballPlayer));
    }

    /**
     * 修改球员管理
     */
    @PreAuthorize("@ss.hasPermi('basketball:player:edit')")
    @Log(title = "球员管理", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult edit(@RequestBody BballPlayer bballPlayer)
    {
        return toAjax(bballPlayerService.updateBballPlayer(bballPlayer));
    }

    /**
     * 删除球员管理
     */
    @PreAuthorize("@ss.hasPermi('basketball:player:remove')")
    @Log(title = "球员管理", businessType = BusinessType.DELETE)
	@DeleteMapping("/{playerIds}")
    public AjaxResult remove(@PathVariable Long[] playerIds)
    {
        return toAjax(bballPlayerService.deleteBballPlayerByPlayerIds(playerIds));
    }
}
