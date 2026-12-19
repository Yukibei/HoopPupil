package hoop.ballshow.web.controller.basketball.player;

import java.util.List;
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
import hoop.ballshow.basketball.player.domain.BballGallery;
import hoop.ballshow.basketball.player.service.IBballGalleryService;
import hoop.ballshow.common.utils.poi.ExcelUtil;
import hoop.ballshow.common.core.page.TableDataInfo;

/**
 * Gallery图片库管理Controller
 *
 * @author yuki
 * @date 2026-03-03
 */
@RestController
@RequestMapping("/basketball/gallery")
public class BballGalleryController extends BaseController
{
    @Autowired
    private IBballGalleryService bballGalleryService;

    /**
     * 查询Gallery图片库管理列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:gallery:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballGallery bballGallery)
    {
        startPage();
        List<BballGallery> list = bballGalleryService.selectBballGalleryList(bballGallery);
        return getDataTable(list);
    }

    /**
     * 导出Gallery图片库管理列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:gallery:export')")
    @Log(title = "Gallery图片库管理", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(HttpServletResponse response, BballGallery bballGallery)
    {
        List<BballGallery> list = bballGalleryService.selectBballGalleryList(bballGallery);
        ExcelUtil<BballGallery> util = new ExcelUtil<BballGallery>(BballGallery.class);
        util.exportExcel(response, list, "Gallery图片库管理数据");
    }

    /**
     * 获取Gallery图片库管理详细信息
     */
    @PreAuthorize("@ss.hasPermi('basketball:gallery:query')")
    @GetMapping(value = "/{imgId}")
    public AjaxResult getInfo(@PathVariable("imgId") Long imgId)
    {
        return success(bballGalleryService.selectBballGalleryByImgId(imgId));
    }

    /**
     * 新增Gallery图片库管理
     */
    @PreAuthorize("@ss.hasPermi('basketball:gallery:add')")
    @Log(title = "Gallery图片库管理", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballGallery bballGallery)
    {
        return toAjax(bballGalleryService.insertBballGallery(bballGallery));
    }

    /**
     * 修改Gallery图片库管理
     */
    @PreAuthorize("@ss.hasPermi('basketball:gallery:edit')")
    @Log(title = "Gallery图片库管理", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult edit(@RequestBody BballGallery bballGallery)
    {
        return toAjax(bballGalleryService.updateBballGallery(bballGallery));
    }

    /**
     * 删除Gallery图片库管理
     */
    @PreAuthorize("@ss.hasPermi('basketball:gallery:remove')")
    @Log(title = "Gallery图片库管理", businessType = BusinessType.DELETE)
	@DeleteMapping("/{imgIds}")
    public AjaxResult remove(@PathVariable Long[] imgIds)
    {
        return toAjax(bballGalleryService.deleteBballGalleryByImgIds(imgIds));
    }
}
