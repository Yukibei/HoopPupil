package hoop.ballshow.web.controller.community;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.community.mapper.BballTrendingMapper;

/**
 * 热搜榜Controller
 *
 * @author yuki
 * @date 2026-03-13
 */
@RestController
@RequestMapping("/community/trending")
public class BballTrendingController extends BaseController
{
    private static final String TRENDING_CACHE_KEY = "community:trending:list";

    private static final String TRENDING_DEEP_CACHE_KEY = "community:trending:deep";

    private static final String TRENDING_ALL_CACHE_KEY = "community:trending:all";

    private static final int TRENDING_CACHE_TTL_MINUTES = 5;

    @Autowired
    private BballTrendingMapper bballTrendingMapper;

    @Autowired
    private RedisCache redisCache;

    /** 热搜列表（实时动态） */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/list")
    public TableDataInfo list()
    {
        List<Map<String, Object>> cached = redisCache.getCacheObject(TRENDING_CACHE_KEY);
        if (cached != null)
        {
            return getDataTable(cached);
        }
        List<Map<String, Object>> list = bballTrendingMapper.selectTrendingList();
        redisCache.setCacheObject(TRENDING_CACHE_KEY, list, TRENDING_CACHE_TTL_MINUTES, TimeUnit.MINUTES);
        return getDataTable(list);
    }

    /** 热搜列表（深度专栏） */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/deep/list")
    public TableDataInfo deepList()
    {
        List<Map<String, Object>> cached = redisCache.getCacheObject(TRENDING_DEEP_CACHE_KEY);
        if (cached != null)
        {
            return getDataTable(cached);
        }
        List<Map<String, Object>> list = bballTrendingMapper.selectDeepTrendingList();
        redisCache.setCacheObject(TRENDING_DEEP_CACHE_KEY, list, TRENDING_CACHE_TTL_MINUTES, TimeUnit.MINUTES);
        return getDataTable(list);
    }

    /** 全量热搜（包含两种分类） */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/all")
    public TableDataInfo allList()
    {
        List<Map<String, Object>> cached = redisCache.getCacheObject(TRENDING_ALL_CACHE_KEY);
        if (cached != null)
        {
            return getDataTable(cached);
        }
        List<Map<String, Object>> realtime = bballTrendingMapper.selectTrendingList();
        List<Map<String, Object>> deep = bballTrendingMapper.selectDeepTrendingList();
        List<Map<String, Object>> result = new ArrayList<>();
        result.addAll(realtime);
        result.addAll(deep);
        redisCache.setCacheObject(TRENDING_ALL_CACHE_KEY, result, TRENDING_CACHE_TTL_MINUTES, TimeUnit.MINUTES);
        return getDataTable(result);
    }
}
