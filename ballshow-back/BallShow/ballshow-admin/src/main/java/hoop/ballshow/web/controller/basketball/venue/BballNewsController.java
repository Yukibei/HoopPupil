package hoop.ballshow.web.controller.basketball.venue;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.ai.cache.service.AiContentCacheService;
import hoop.ballshow.ai.cache.support.AiContentCacheHit;
import hoop.ballshow.ai.cache.support.AiContentCacheLookup;
import hoop.ballshow.ai.cache.support.AiContentCacheSaveRequest;
import hoop.ballshow.basketball.venue.domain.BballNews;
import hoop.ballshow.basketball.venue.service.IBballNewsService;
import hoop.ballshow.basketball.venue.service.client.NewsRemoteClient;
import hoop.ballshow.basketball.venue.service.support.NewsFeedPersistenceSupport;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Map;

/**
 * 赛事资讯Controller
 *
 * @author ballshow
 * @date 2026-03-10
 */
@RestController
@RequestMapping("/basketball/news")
public class BballNewsController extends BaseController
{
    private static final Logger log = LoggerFactory.getLogger(BballNewsController.class);

    @Autowired
    private IBballNewsService bballNewsService;

    @Autowired
    private AiContentCacheService aiContentCacheService;

    @Autowired
    private NewsFeedPersistenceSupport newsFeedPersistenceSupport;

    @Autowired
    private NewsRemoteClient newsRemoteClient;

    /**
     * 实时资讯聚合（转发 Python /news/feed）
     */
    @PreAuthorize("@ss.hasPermi('basketball:news:list')")
    @GetMapping("/feed")
    public AjaxResult feed(
        @RequestParam(value = "limit", defaultValue = "30") Integer limit,
        @RequestParam(value = "source", required = false) String source)
    {
        try
        {
            return AjaxResult.success(
                newsFeedPersistenceSupport.resolveFeed(limit, source, () -> newsRemoteClient.fetchFeed(limit, source))
            );
        }
        catch (org.springframework.web.client.ResourceAccessException e)
        {
            log.error("获取实时资讯超时或连接失败: {}", e.getMessage());
            return AjaxResult.error("获取实时资讯超时，请稍后重试");
        }
        catch (org.springframework.web.client.HttpStatusCodeException e)
        {
            log.error("获取实时资讯HTTP错误 [{}]: {}", e.getStatusCode(), e.getMessage());
            return AjaxResult.error("数据源响应异常: " + e.getStatusCode());
        }
        catch (Exception e)
        {
            log.error("获取实时资讯失败: {}", e.getMessage(), e);
            return AjaxResult.error("获取实时资讯失败，请稍后重试");
        }
    }

    @PreAuthorize("@ss.hasPermi('basketball:news:edit')")
    @Log(title = "资讯缓存刷新", businessType = BusinessType.UPDATE)
    @PostMapping("/feed/refresh")
    public AjaxResult refreshFeed(
        @RequestParam(value = "limit", defaultValue = "30") Integer limit,
        @RequestParam(value = "source", required = false) String source)
    {
        try
        {
            return AjaxResult.success(
                newsFeedPersistenceSupport.refreshFeed(limit, source, () -> newsRemoteClient.fetchFeed(limit, source))
            );
        }
        catch (Exception e)
        {
            log.error("资讯缓存刷新失败: {}", e.getMessage(), e);
            return AjaxResult.error("缓存刷新失败，请稍后重试");
        }
    }

    @PreAuthorize("@ss.hasPermi('basketball:news:edit')")
    @Log(title = "资讯缓存预热", businessType = BusinessType.UPDATE)
    @PostMapping("/feed/preheat")
    public AjaxResult preheatFeed(@RequestParam(value = "limit", defaultValue = "50") Integer limit)
    {
        try
        {
            return AjaxResult.success(
                newsFeedPersistenceSupport.refreshFeed(limit, null, () -> newsRemoteClient.fetchFeed(limit, null))
            );
        }
        catch (Exception e)
        {
            log.error("资讯缓存预热失败: {}", e.getMessage(), e);
            return AjaxResult.error("缓存预热失败，请稍后重试");
        }
    }

    @PreAuthorize("@ss.hasPermi('basketball:news:list')")
    @GetMapping("/feed/status")
    public AjaxResult feedStatus(@RequestParam(value = "source", required = false) String source)
    {
        return AjaxResult.success(newsFeedPersistenceSupport.getFeedStatus(source));
    }

    @PreAuthorize("@ss.hasPermi('basketball:news:list')")
    @GetMapping("/article")
    public AjaxResult article(@RequestParam("source") String source, @RequestParam("url") String articleUrl)
    {
        try
        {
            return AjaxResult.success(newsRemoteClient.fetchArticle(source, articleUrl));
        }
        catch (Exception ex)
        {
            log.warn("获取资讯正文失败: {}", ex.getMessage());
            return AjaxResult.success(Collections.singletonMap("content", ""));
        }
    }

    @PreAuthorize("@ss.hasPermi('basketball:news:remove')")
    @Log(title = "资讯缓存清理", businessType = BusinessType.CLEAN)
    @DeleteMapping("/feed/expired")
    public AjaxResult cleanExpiredFeed(@RequestParam(value = "retentionDays", defaultValue = "7") Integer retentionDays)
    {
        return toAjax(newsFeedPersistenceSupport.clearExpiredFeed(retentionDays, SecurityUtils.getUsername()));
    }

    /**
     * AI 摘要（转发 Python /news/summary）
     */
    @PreAuthorize("@ss.hasPermi('basketball:news:list')")
    @GetMapping("/summary")
    public AjaxResult summary(
        @RequestParam("url") String articleUrl,
        @RequestParam(value = "title", required = false) String title,
        @RequestParam(value = "content", required = false) String content)
    {
        try
        {
            AiContentCacheHit cacheHit = aiContentCacheService.findHit(buildNewsSummaryLookup(articleUrl));
            Map<String, Object> cachedBody = parseCachedSummaryBody(cacheHit);
            if (hasUsableSummary(cachedBody))
            {
                return AjaxResult.success(cachedBody);
            }

            Map<String, Object> body = newsRemoteClient.fetchSummary(articleUrl, title, content);
            if (hasUsableSummary(body))
            {
                aiContentCacheService.save(buildNewsSummarySaveRequest(articleUrl, body));
            }
            return AjaxResult.success(body);
        }
        catch (org.springframework.web.client.ResourceAccessException e)
        {
            log.error("AI摘要请求超时: {}", e.getMessage());
            return AjaxResult.error("AI 摘要生成超时，请稍后重试");
        }
        catch (Exception e)
        {
            log.error("AI摘要请求失败: {}", e.getMessage(), e);
            return AjaxResult.error("AI 摘要生成失败");
        }
    }

    @PreAuthorize("@ss.hasPermi('basketball:news:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballNews bballNews)
    {
        startPage();
        List<BballNews> list = bballNewsService.selectBballNewsList(bballNews);
        return getDataTable(list);
    }

    @PreAuthorize("@ss.hasPermi('basketball:news:query')")
    @GetMapping(value = "/{newsId:\\d+}")
    public AjaxResult getInfo(@PathVariable("newsId") Long newsId)
    {
        return success(bballNewsService.selectBballNewsByNewsId(newsId));
    }

    @PreAuthorize("@ss.hasPermi('community:post:add')")
    @Log(title = "资讯转社区帖子", businessType = BusinessType.INSERT)
    @PostMapping("/{newsId:\\d+}/community/post")
    public AjaxResult createCommunityPost(@PathVariable("newsId") Long newsId)
    {
        return AjaxResult.success("转帖成功", bballNewsService.createCommunityPostFromNews(newsId));
    }

    @PreAuthorize("@ss.hasPermi('community:post:list')")
    @GetMapping("/{newsId:\\d+}/community/posts")
    public AjaxResult listRelatedCommunityPosts(
        @PathVariable("newsId") Long newsId,
        @RequestParam(value = "limit", defaultValue = "3") Integer limit)
    {
        return AjaxResult.success(bballNewsService.selectRelatedCommunityPosts(newsId, limit));
    }

    @PreAuthorize("@ss.hasPermi('basketball:news:add')")
    @Log(title = "赛事资讯", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballNews bballNews)
    {
        return toAjax(bballNewsService.insertBballNews(bballNews));
    }

    @PreAuthorize("@ss.hasPermi('basketball:news:edit')")
    @Log(title = "赛事资讯", businessType = BusinessType.UPDATE)
    @PutMapping
    public AjaxResult edit(@RequestBody BballNews bballNews)
    {
        return toAjax(bballNewsService.updateBballNews(bballNews));
    }

    @PreAuthorize("@ss.hasPermi('basketball:news:remove')")
    @Log(title = "赛事资讯", businessType = BusinessType.DELETE)
    @DeleteMapping("/{newsIds}")
    public AjaxResult remove(@PathVariable Long[] newsIds)
    {
        return toAjax(bballNewsService.deleteBballNewsByNewsIds(newsIds));
    }

    private AiContentCacheLookup buildNewsSummaryLookup(String articleUrl)
    {
        AiContentCacheLookup lookup = new AiContentCacheLookup();
        lookup.setUserId(SecurityUtils.getUserId());
        lookup.setContentType("news_summary");
        lookup.setBizKey("url:" + articleUrl);
        lookup.setMatchGroup("summary");
        lookup.setPromptText(articleUrl);
        lookup.setSimilarityEnabled(false);
        return lookup;
    }

    private AiContentCacheSaveRequest buildNewsSummarySaveRequest(String articleUrl, Map<String, Object> body)
    {
        AiContentCacheSaveRequest request = new AiContentCacheSaveRequest();
        request.setUserId(SecurityUtils.getUserId());
        request.setContentType("news_summary");
        request.setBizKey("url:" + articleUrl);
        request.setMatchGroup("summary");
        request.setPromptText(articleUrl);
        request.setSourceRecordId(0L);
        request.setContentData(JSON.toJSONString(body == null ? Collections.emptyMap() : body));
        request.setExpireTime(DateUtils.addDays(new Date(), 3));
        request.setOperator(SecurityUtils.getUsername());
        return request;
    }

    private Map<String, Object> parseCachedSummaryBody(AiContentCacheHit cacheHit)
    {
        if (cacheHit == null || cacheHit.getContentData() == null)
        {
            return null;
        }
        return JSON.parseObject(cacheHit.getContentData(), Map.class);
    }

    private boolean hasUsableSummary(Map<String, Object> body)
    {
        if (body == null)
        {
            return false;
        }
        Object summaryValue = body.get("summary");
        if (summaryValue == null)
        {
            return false;
        }

        String summary = String.valueOf(summaryValue).trim();
        return !summary.isEmpty() && !isFallbackSummary(summary);
    }

    private boolean isFallbackSummary(String summary)
    {
        return summary.startsWith("暂无摘要") || summary.startsWith("摘要生成超时或失败");
    }
}
