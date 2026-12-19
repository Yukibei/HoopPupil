package hoop.ballshow.community.service.impl;

import java.util.List;
import java.util.concurrent.TimeUnit;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import hoop.ballshow.community.mapper.BballArticleMapper;
import hoop.ballshow.community.domain.BballArticle;
import hoop.ballshow.community.service.IBballArticleService;

/**
 * 专栏文章Service实现
 *
 * @author yuki
 * @date 2026-03-13
 */
@Service
public class BballArticleServiceImpl implements IBballArticleService
{
    private static final String ARTICLE_CACHE_KEY = "community:article:";

    private static final String ARTICLE_VIEW_KEY = "community:article:views:";

    private static final int ARTICLE_CACHE_TTL_MINUTES = 10;

    @Autowired
    private BballArticleMapper bballArticleMapper;

    @Autowired
    private RedisCache redisCache;

    @Override
    public BballArticle selectBballArticleByArticleId(Long articleId)
    {
        // 浏览量用 Redis 原子递增，避免每次详情查询都 UPDATE DB
        redisCache.increment(ARTICLE_VIEW_KEY + articleId);

        String cacheKey = ARTICLE_CACHE_KEY + articleId;
        BballArticle cached = redisCache.getCacheObject(cacheKey);
        if (cached != null)
        {
            return cached;
        }
        // 缓存 miss 时回刷 Redis 计数到 DB 再查
        flushViewCount(articleId);
        BballArticle article = bballArticleMapper.selectBballArticleByArticleId(articleId);
        if (article != null)
        {
            redisCache.setCacheObject(cacheKey, article, ARTICLE_CACHE_TTL_MINUTES, TimeUnit.MINUTES);
        }
        return article;
    }

    @Override
    public List<BballArticle> selectBballArticleList(BballArticle bballArticle) { return bballArticleMapper.selectBballArticleList(bballArticle); }

    @Override
    public int insertBballArticle(BballArticle bballArticle)
    {
        bballArticle.setAuthorId(SecurityUtils.getUserId());
        bballArticle.setCreateBy(SecurityUtils.getUsername());
        bballArticle.setCreateTime(DateUtils.getNowDate());
        return bballArticleMapper.insertBballArticle(bballArticle);
    }

    @Override
    public int updateBballArticle(BballArticle bballArticle)
    {
        bballArticle.setUpdateTime(DateUtils.getNowDate());
        int rows = bballArticleMapper.updateBballArticle(bballArticle);
        if (rows > 0 && bballArticle.getArticleId() != null)
        {
            redisCache.deleteObject(ARTICLE_CACHE_KEY + bballArticle.getArticleId());
        }
        return rows;
    }

    @Override
    public int deleteBballArticleByArticleIds(Long[] articleIds)
    {
        int rows = bballArticleMapper.deleteBballArticleByArticleIds(articleIds);
        if (rows > 0 && articleIds != null)
        {
            for (Long articleId : articleIds)
            {
                redisCache.deleteObject(ARTICLE_CACHE_KEY + articleId);
            }
        }
        return rows;
    }

    @Override
    public int deleteBballArticleByArticleId(Long articleId)
    {
        int rows = bballArticleMapper.deleteBballArticleByArticleId(articleId);
        if (rows > 0)
        {
            redisCache.deleteObject(ARTICLE_CACHE_KEY + articleId);
            redisCache.deleteObject(ARTICLE_VIEW_KEY + articleId);
        }
        return rows;
    }

    /**
     * 将 Redis 中累积的浏览量回刷到 DB，然后清除 Redis 计数。
     * 在缓存 miss（即将重新查 DB）时触发，保证 DB 数据相对准确。
     */
    private void flushViewCount(Long articleId)
    {
        String viewKey = ARTICLE_VIEW_KEY + articleId;
        Number pending = redisCache.getCacheObject(viewKey);
        if (pending != null && pending.longValue() > 0)
        {
            bballArticleMapper.incrementViewCountBy(articleId, pending.intValue());
            redisCache.deleteObject(viewKey);
        }
    }
}
