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
import org.springframework.web.bind.annotation.RestController;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.basketball.player.domain.BballTeam;
import hoop.ballshow.basketball.player.service.IBballTeamService;
import hoop.ballshow.basketball.service.impl.BasketballModuleRealtimeService;
import hoop.ballshow.common.utils.poi.ExcelUtil;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.web.controller.basketball.support.BasketballRealtimeResponseSupport;

/**
 * 球队管理Controller
 *
 * @author yuki
 * @date 2026-03-03
 */
@RestController
@RequestMapping("/basketball/team")
public class BballTeamController extends BaseController
{
    @Autowired
    private IBballTeamService bballTeamService;

    @Autowired
    private BasketballModuleRealtimeService basketballModuleRealtimeService;

    @Autowired
    private BasketballRealtimeResponseSupport basketballRealtimeResponseSupport;

    /**
     * 查询球队管理列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:team:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballTeam bballTeam)
    {
        basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        startPage();
        List<BballTeam> list = bballTeamService.selectBballTeamList(bballTeam);
        return getDataTable(list);
    }

    /**
     * 导出球队管理列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:team:export')")
    @Log(title = "球队管理", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(HttpServletResponse response, BballTeam bballTeam)
    {
        List<BballTeam> list = bballTeamService.selectBballTeamList(bballTeam);
        ExcelUtil<BballTeam> util = new ExcelUtil<BballTeam>(BballTeam.class);
        util.exportExcel(response, list, "球队管理数据");
    }

    /**
     * 获取球队管理详细信息
     */
    @PreAuthorize("@ss.hasPermi('basketball:team:query')")
    @GetMapping(value = "/{teamId}")
    public AjaxResult getInfo(@PathVariable("teamId") Long teamId)
    {
        Map<String, Object> syncMeta = basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        return basketballRealtimeResponseSupport.appendSyncMeta(
                success(bballTeamService.selectBballTeamByTeamId(teamId)),
                syncMeta
        );
    }

    /**
     * 新增球队管理
     */
    @PreAuthorize("@ss.hasPermi('basketball:team:add')")
    @Log(title = "球队管理", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballTeam bballTeam)
    {
        return toAjax(bballTeamService.insertBballTeam(bballTeam));
    }

    /**
     * 修改球队管理
     */
    @PreAuthorize("@ss.hasPermi('basketball:team:edit')")
    @Log(title = "球队管理", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult edit(@RequestBody BballTeam bballTeam)
    {
        return toAjax(bballTeamService.updateBballTeam(bballTeam));
    }

    /**
     * 删除球队管理
     */
    @PreAuthorize("@ss.hasPermi('basketball:team:remove')")
    @Log(title = "球队管理", businessType = BusinessType.DELETE)
	@DeleteMapping("/{teamIds}")
    public AjaxResult remove(@PathVariable Long[] teamIds)
    {
        return toAjax(bballTeamService.deleteBballTeamByTeamIds(teamIds));
    }
}
