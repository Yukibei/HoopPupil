package hoop.ballshow.web.controller.community;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.community.domain.BballArticle;
import hoop.ballshow.community.service.IBballArticleService;
import hoop.ballshow.common.core.page.TableDataInfo;

/**
 * 专栏文章Controller
 *
 * @author yuki
 * @date 2026-03-13
 */
@RestController
@RequestMapping("/community/article")
public class BballArticleController extends BaseController
{
    @Autowired
    private IBballArticleService bballArticleService;

    /** 专栏列表（分页） */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/list")
    public TableDataInfo list(BballArticle bballArticle)
    {
        startPage();
        List<BballArticle> list = bballArticleService.selectBballArticleList(bballArticle);
        return getDataTable(list);
    }

    /** 专栏详情 */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/{articleId}")
    public AjaxResult getInfo(@PathVariable("articleId") Long articleId)
    {
        return success(bballArticleService.selectBballArticleByArticleId(articleId));
    }

    /** 新增专栏 */
    @PreAuthorize("@ss.hasPermi('community:article:add')")
    @Log(title = "专栏文章", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballArticle bballArticle)
    {
        return toAjax(bballArticleService.insertBballArticle(bballArticle));
    }

    /** 编辑专栏 */
    @PreAuthorize("@ss.hasPermi('community:article:edit')")
    @Log(title = "专栏文章", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult edit(@RequestBody BballArticle bballArticle)
    {
        return toAjax(bballArticleService.updateBballArticle(bballArticle));
    }

    /** 删除专栏 */
    @PreAuthorize("@ss.hasPermi('community:article:remove')")
    @Log(title = "专栏文章", businessType = BusinessType.DELETE)
    @DeleteMapping("/{articleIds}")
    public AjaxResult remove(@PathVariable Long[] articleIds)
    {
        return toAjax(bballArticleService.deleteBballArticleByArticleIds(articleIds));
    }
}
