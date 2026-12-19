package hoop.ballshow.community.service.impl;

import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.community.domain.BballArticle;
import hoop.ballshow.community.mapper.BballArticleMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballArticleServiceImplTest
{
    @Mock
    private BballArticleMapper bballArticleMapper;

    @Mock
    private RedisCache redisCache;

    @InjectMocks
    private BballArticleServiceImpl service;

    @Test
    void selectBballArticleByArticleId_shouldCacheMapperResultOnMiss()
    {
        BballArticle article = new BballArticle();
        article.setArticleId(10L);
        article.setTitle("缓存测试");
        when(redisCache.getCacheObject("community:article:10")).thenReturn(null);
        when(bballArticleMapper.selectBballArticleByArticleId(10L)).thenReturn(article);

        BballArticle result = service.selectBballArticleByArticleId(10L);

        assertEquals("缓存测试", result.getTitle());
        verify(bballArticleMapper).incrementViewCount(10L);
        verify(bballArticleMapper).selectBballArticleByArticleId(10L);
        verify(redisCache).setCacheObject("community:article:10", article, 10, TimeUnit.MINUTES);
    }

    @Test
    void selectBballArticleByArticleId_shouldReturnCachedArticleWithoutQueryingMapper()
    {
        BballArticle cached = new BballArticle();
        cached.setArticleId(10L);
        cached.setTitle("命中缓存");
        when(redisCache.getCacheObject("community:article:10")).thenReturn(cached);

        BballArticle result = service.selectBballArticleByArticleId(10L);

        assertEquals("命中缓存", result.getTitle());
        verify(bballArticleMapper).incrementViewCount(10L);
        verify(bballArticleMapper, never()).selectBballArticleByArticleId(10L);
    }

    @Test
    void updateBballArticle_shouldEvictCacheWhenUpdateSucceeds()
    {
        BballArticle article = new BballArticle();
        article.setArticleId(10L);
        when(bballArticleMapper.updateBballArticle(article)).thenReturn(1);

        int rows = service.updateBballArticle(article);

        assertEquals(1, rows);
        verify(redisCache).deleteObject("community:article:10");
    }

    @Test
    void deleteBballArticleByArticleId_shouldEvictCacheWhenDeleteSucceeds()
    {
        when(bballArticleMapper.deleteBballArticleByArticleId(10L)).thenReturn(1);

        int rows = service.deleteBballArticleByArticleId(10L);

        assertEquals(1, rows);
        verify(redisCache).deleteObject("community:article:10");
    }

    @Test
    void deleteBballArticleByArticleIds_shouldEvictEveryArticleCacheWhenDeleteSucceeds()
    {
        Long[] articleIds = {10L, 11L};
        when(bballArticleMapper.deleteBballArticleByArticleIds(articleIds)).thenReturn(2);

        int rows = service.deleteBballArticleByArticleIds(articleIds);

        assertEquals(2, rows);
        verify(redisCache).deleteObject("community:article:10");
        verify(redisCache).deleteObject("community:article:11");
    }
}
