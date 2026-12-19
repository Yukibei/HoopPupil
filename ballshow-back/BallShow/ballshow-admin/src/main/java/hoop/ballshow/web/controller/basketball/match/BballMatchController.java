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
import hoop.ballshow.basketball.match.domain.BballMatch;
import hoop.ballshow.basketball.match.service.IBballMatchService;
import hoop.ballshow.basketball.service.impl.BasketballModuleRealtimeService;
import hoop.ballshow.common.utils.poi.ExcelUtil;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.web.controller.basketball.support.BasketballRealtimeResponseSupport;

/**
 * 比赛管理Controller
 *
 * @author yuki
 * @date 2026-03-03
 */
@RestController
@RequestMapping("/basketball/match")
public class BballMatchController extends BaseController
{
    @Autowired
    private IBballMatchService bballMatchService;

    @Autowired
    private BasketballModuleRealtimeService basketballModuleRealtimeService;

    @Autowired
    private BasketballRealtimeResponseSupport basketballRealtimeResponseSupport;

    /**
     * 查询比赛管理列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:match:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballMatch bballMatch, @RequestParam(value = "matchDateStr", required = false) String matchDateStr)
    {
        basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        // 将 matchDateStr 设置到 bballMatch 对象中，以便在 SQL 查询中使用
        if (matchDateStr != null && !matchDateStr.isEmpty()) {
            bballMatch.setMatchDateStr(matchDateStr);
        }
        startPage();
        List<BballMatch> list = bballMatchService.selectBballMatchList(bballMatch);
        return getDataTable(list);
    }

    /**
     * 导出比赛管理列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:match:export')")
    @Log(title = "比赛管理", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(HttpServletResponse response, BballMatch bballMatch)
    {
        List<BballMatch> list = bballMatchService.selectBballMatchList(bballMatch);
        ExcelUtil<BballMatch> util = new ExcelUtil<BballMatch>(BballMatch.class);
        util.exportExcel(response, list, "比赛管理数据");
    }

    /**
     * 获取比赛管理详细信息
     */
    @PreAuthorize("@ss.hasPermi('basketball:match:query')")
    @GetMapping(value = "/{matchId}")
    public AjaxResult getInfo(@PathVariable("matchId") Long matchId)
    {
        Map<String, Object> syncMeta = basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        return basketballRealtimeResponseSupport.appendSyncMeta(
                success(bballMatchService.selectBballMatchByMatchId(matchId)),
                syncMeta
        );
    }

    /**
     * 新增比赛管理
     */
    @PreAuthorize("@ss.hasPermi('basketball:match:add')")
    @Log(title = "比赛管理", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballMatch bballMatch)
    {
        return toAjax(bballMatchService.insertBballMatch(bballMatch));
    }

    /**
     * 修改比赛管理
     */
    @PreAuthorize("@ss.hasPermi('basketball:match:edit')")
    @Log(title = "比赛管理", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult edit(@RequestBody BballMatch bballMatch)
    {
        return toAjax(bballMatchService.updateBballMatch(bballMatch));
    }

    /**
     * 删除比赛管理
     */
    @PreAuthorize("@ss.hasPermi('basketball:match:remove')")
    @Log(title = "比赛管理", businessType = BusinessType.DELETE)
	@DeleteMapping("/{matchIds}")
    public AjaxResult remove(@PathVariable Long[] matchIds)
    {
        return toAjax(bballMatchService.deleteBballMatchByMatchIds(matchIds));
    }
}
