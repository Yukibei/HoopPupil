package hoop.ballshow.web.controller.community;

import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.community.mapper.BballTrendingMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballTrendingControllerTest
{
    @Mock
    private BballTrendingMapper bballTrendingMapper;

    @Mock
    private RedisCache redisCache;

    @InjectMocks
    private BballTrendingController controller;

    @Test
    void list_shouldReturnCachedDataWhenCacheHit()
    {
        List<Map<String, Object>> cached = Collections.singletonList(buildItem("热帖"));
        when(redisCache.getCacheObject("community:trending:list")).thenReturn(cached);

        TableDataInfo result = controller.list();

        assertEquals(1L, result.getTotal());
        assertEquals(cached, result.getRows());
        verify(bballTrendingMapper, never()).selectTrendingList();
    }

    @Test
    void deepList_shouldCacheMapperResultOnMiss()
    {
        List<Map<String, Object>> mapperResult = Collections.singletonList(buildItem("深度"));
        when(redisCache.getCacheObject("community:trending:deep")).thenReturn(null);
        when(bballTrendingMapper.selectDeepTrendingList()).thenReturn(mapperResult);

        TableDataInfo result = controller.deepList();

        assertEquals(1L, result.getTotal());
        assertEquals(mapperResult, result.getRows());
        verify(redisCache).setCacheObject("community:trending:deep", mapperResult, 5, TimeUnit.MINUTES);
    }

    @Test
    void allList_shouldMergeAndCacheAllTrendingRows()
    {
        List<Map<String, Object>> realtime = Collections.singletonList(buildItem("实时"));
        List<Map<String, Object>> deep = Collections.singletonList(buildItem("专栏"));
        when(redisCache.getCacheObject("community:trending:all")).thenReturn(null);
        when(bballTrendingMapper.selectTrendingList()).thenReturn(realtime);
        when(bballTrendingMapper.selectDeepTrendingList()).thenReturn(deep);

        TableDataInfo result = controller.allList();

        assertEquals(2L, result.getTotal());
        assertEquals(2, result.getRows().size());
        verify(redisCache).setCacheObject("community:trending:all", result.getRows(), 5, TimeUnit.MINUTES);
    }

    private Map<String, Object> buildItem(String title)
    {
        List<Object> item = new ArrayList<>();
        item.add(title);
        return Collections.singletonMap("title", item.get(0));
    }
}
