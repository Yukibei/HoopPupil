package hoop.ballshow.web.controller.basketball.venue;

import java.util.List;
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
import hoop.ballshow.basketball.venue.domain.BballCourt;
import hoop.ballshow.basketball.venue.service.IBballCourtService;
import hoop.ballshow.common.core.page.TableDataInfo;

/**
 * 篮球场场地管理Controller
 *
 * @author ballshow
 * @date 2026-03-10
 */
@RestController
@RequestMapping("/basketball/court")
public class BballCourtController extends BaseController
{
    @Autowired
    private IBballCourtService bballCourtService;

    /**
     * 查询篮球场列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:court:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballCourt bballCourt)
    {
        startPage();
        List<BballCourt> list = bballCourtService.selectBballCourtList(bballCourt);
        return getDataTable(list);
    }

    /**
     * 获取篮球场详情
     */
    @PreAuthorize("@ss.hasPermi('basketball:court:query')")
    @GetMapping(value = "/{courtId}")
    public AjaxResult getInfo(@PathVariable("courtId") Long courtId)
    {
        return success(bballCourtService.selectBballCourtByCourtId(courtId));
    }

    /**
     * 新增篮球场
     */
    @PreAuthorize("@ss.hasPermi('basketball:court:add')")
    @Log(title = "篮球场管理", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballCourt bballCourt)
    {
        return toAjax(bballCourtService.insertBballCourt(bballCourt));
    }

    /**
     * 编辑篮球场
     */
    @PreAuthorize("@ss.hasPermi('basketball:court:edit')")
    @Log(title = "篮球场管理", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult edit(@RequestBody BballCourt bballCourt)
    {
        return toAjax(bballCourtService.updateBballCourt(bballCourt));
    }

    /**
     * 删除篮球场
     */
    @PreAuthorize("@ss.hasPermi('basketball:court:remove')")
    @Log(title = "篮球场管理", businessType = BusinessType.DELETE)
    @DeleteMapping("/{courtIds}")
    public AjaxResult remove(@PathVariable Long[] courtIds)
    {
        return toAjax(bballCourtService.deleteBballCourtByCourtIds(courtIds));
    }
}
