package hoop.ballshow.basketball.service.impl;

import hoop.ballshow.common.utils.DateUtils;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class BasketballModuleRealtimeService
{
    private static final int DEFAULT_STALE_HOURS = 12;
    private static final long CONTENT_SYNC_THROTTLE_MILLIS = 3L * 60L * 1000L;

    private final Object contentSyncLock = new Object();
    private volatile long lastContentSyncAt = 0L;

    @Resource
    private BasketballRealtimeDataService basketballRealtimeDataService;

    @Resource
    private BasketballLiveScheduleSyncSupport basketballLiveScheduleSyncSupport;

    @Resource
    private BasketballLiveBoxScoreSyncSupport basketballLiveBoxScoreSyncSupport;

    public Map<String, Object> ensureRealtimeModuleData(Integer staleHours, boolean force)
    {
        int threshold = staleHours == null ? DEFAULT_STALE_HOURS : staleHours;
        Map<String, Object> result = new LinkedHashMap<>();
        Map<String, Object> coreSync = basketballRealtimeDataService.syncIfStale(threshold, force);
        result.put("coreSync", coreSync);

        if (!force && isContentSyncThrottled())
        {
            return buildCachedResult(result);
        }

        synchronized (contentSyncLock)
        {
            if (!force && isContentSyncThrottled())
            {
                return buildCachedResult(result);
            }
            lastContentSyncAt = System.currentTimeMillis();
        }

        List<String> warnings = new ArrayList<>();
        int scheduleCount = 0;
        int upsertedStatCount = 0;
        int syntheticShotCount = 0;

        try
        {
            List<Map<String, Object>> recentMatches = basketballLiveScheduleSyncSupport.refreshRecentSchedules();
            scheduleCount = recentMatches.size();
            BasketballLiveBoxScoreSyncSupport.StatsSyncSummary statsSyncSummary =
                    basketballLiveBoxScoreSyncSupport.syncBoxScoreStats(recentMatches);
            upsertedStatCount = statsSyncSummary.getUpsertedStatCount();
            syntheticShotCount = statsSyncSummary.getSyntheticShotCount();

            result.put("status", "realtime");
            result.put("sourceType", "realtime");
            result.put("note", "已完成实时数据刷新");
        }
        catch (Exception ex)
        {
            warnings.add(extractRootMessage(ex));
            result.put("status", "partial_failed");
            result.put("sourceType", "cached");
            result.put("note", "实时源部分不可用，已回退数据库缓存");
        }

        result.put("scheduleCount", scheduleCount);
        result.put("upsertedStatCount", upsertedStatCount);
        result.put("syntheticShotCount", syntheticShotCount);
        result.put("warnings", warnings);
        result.put("syncedAt", nowText());
        return result;
    }

    private boolean isContentSyncThrottled()
    {
        return System.currentTimeMillis() - lastContentSyncAt < CONTENT_SYNC_THROTTLE_MILLIS;
    }

    private String nowText()
    {
        return DateUtils.parseDateToStr(DateUtils.YYYY_MM_DD_HH_MM_SS, DateUtils.getNowDate());
    }

    private String extractRootMessage(Exception exception)
    {
        Throwable current = exception;
        while (current.getCause() != null)
        {
            current = current.getCause();
        }
        return StringUtils.defaultIfBlank(current.getMessage(), "未知异常");
    }

    private Map<String, Object> buildCachedResult(Map<String, Object> result)
    {
        result.put("status", "cached");
        result.put("sourceType", "cached");
        result.put("note", "内容同步节流中，使用数据库最新可用数据");
        result.put("scheduleCount", 0);
        result.put("upsertedStatCount", 0);
        result.put("syntheticShotCount", 0);
        result.put("warnings", new ArrayList<>());
        result.put("syncedAt", nowText());
        return result;
    }
}
