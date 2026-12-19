package hoop.ballshow.web.controller.ai;

import hoop.ballshow.ai.cache.domain.BballAiContentCache;
import hoop.ballshow.ai.cache.service.AiContentCacheService;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.common.utils.SecurityUtils;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.annotation.Resource;
import java.util.List;

@RestController
@RequestMapping("/ai/content-cache")
public class BballAiContentCacheController extends BaseController
{
    @Resource
    private AiContentCacheService aiContentCacheService;

    @PreAuthorize("@ss.hasPermi('ai:contentcache:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballAiContentCache query)
    {
        startPage();
        List<BballAiContentCache> list = aiContentCacheService.selectList(query);
        return getDataTable(list);
    }

    @PreAuthorize("@ss.hasPermi('ai:contentcache:query')")
    @GetMapping("/{cacheId}")
    public AjaxResult getInfo(@PathVariable("cacheId") Long cacheId)
    {
        return success(aiContentCacheService.selectByCacheId(cacheId));
    }

    @PreAuthorize("@ss.hasPermi('ai:contentcache:remove')")
    @Log(title = "AI 内容缓存", businessType = BusinessType.DELETE)
    @DeleteMapping("/{cacheIds}")
    public AjaxResult remove(@PathVariable Long[] cacheIds)
    {
        return toAjax(aiContentCacheService.deleteByCacheIds(cacheIds));
    }

    @PreAuthorize("@ss.hasPermi('ai:contentcache:clean')")
    @Log(title = "AI 内容缓存", businessType = BusinessType.CLEAN)
    @PostMapping("/clean-expired")
    public AjaxResult cleanExpired()
    {
        return AjaxResult.success(aiContentCacheService.clearExpired(SecurityUtils.getUsername()));
    }
}
