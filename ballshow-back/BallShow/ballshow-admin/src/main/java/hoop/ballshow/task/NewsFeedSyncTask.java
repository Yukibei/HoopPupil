package hoop.ballshow.task;

import hoop.ballshow.basketball.venue.service.client.NewsRemoteClient;
import hoop.ballshow.basketball.venue.service.support.NewsFeedPersistenceSupport;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;
import java.util.List;
import java.util.Map;

@Component
public class NewsFeedSyncTask
{
    private static final Logger log = LoggerFactory.getLogger(NewsFeedSyncTask.class);

    @Resource
    private NewsFeedPersistenceSupport newsFeedPersistenceSupport;

    @Resource
    private NewsRemoteClient newsRemoteClient;

    @Value("${ballshow.news-feed-sync-limit:60}")
    private int syncLimit;

    @Value("${ballshow.news-feed-retention-days:7}")
    private int retentionDays;

    /**
     * 远端资讯源仅提供滚动 feed，默认采用周期性同步降低漏采风险。
     */
    @Scheduled(cron = "${ballshow.news-feed-sync-cron:0 0 */3 * * ?}")
    public void syncFeed()
    {
        try
        {
            Map<String, Object> result = newsFeedPersistenceSupport.refreshFeed(
                syncLimit,
                null,
                () -> newsRemoteClient.fetchFeed(syncLimit, null)
            );
            int size = extractItemSize(result);
            if (size > 0)
            {
                log.info("赛事资讯定时同步完成，同步条数={}", size);
            }
        }
        catch (Exception e)
        {
            log.error("赛事资讯定时同步异常", e);
        }
    }

    @Scheduled(cron = "${ballshow.news-feed-cleanup-cron:0 40 3 * * ?}")
    public void cleanExpiredFeed()
    {
        try
        {
            int affected = newsFeedPersistenceSupport.clearExpiredFeed(retentionDays, "system");
            if (affected > 0)
            {
                log.info("赛事资讯过期缓存清理完成，清理数量={}", affected);
            }
        }
        catch (Exception e)
        {
            log.error("赛事资讯过期缓存清理异常", e);
        }
    }

    @SuppressWarnings("unchecked")
    private int extractItemSize(Map<String, Object> result)
    {
        Object items = result == null ? null : result.get("items");
        return items instanceof List ? ((List<Object>) items).size() : 0;
    }
}
