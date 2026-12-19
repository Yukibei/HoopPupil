package hoop.ballshow.basketball.venue.service.support;

import hoop.ballshow.basketball.venue.domain.BballNews;
import hoop.ballshow.basketball.venue.mapper.BballNewsMapper;
import hoop.ballshow.common.utils.DateUtils;
import org.apache.commons.lang3.StringUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Supplier;

/**
 * 瀹炴椂璧勮鎶撳彇鎸佷箙鍖栨敮鎸佺被銆? */
@Component
public class NewsFeedPersistenceSupport
{
    private static final Logger log = LoggerFactory.getLogger(NewsFeedPersistenceSupport.class);
    private static final String SYSTEM_OPERATOR = "system";
    private static final int FEED_WINDOW_DAYS = 14;

    private final BballNewsMapper newsMapper;
    private final TransactionTemplate transactionTemplate;
    private final AtomicBoolean refreshInFlight = new AtomicBoolean(false);
    private volatile long lastRefreshAt;

    public NewsFeedPersistenceSupport(
        BballNewsMapper newsMapper,
        TransactionTemplate transactionTemplate)
    {
        this.newsMapper = newsMapper;
        this.transactionTemplate = transactionTemplate;
    }

    public Map<String, Object> resolveFeed(int limit, String source, Supplier<Map<String, Object>> remoteLoader)
    {
        int safeLimit = limit > 0 ? limit : 30;
        List<BballNews> cachedNews = safeLoadCachedNews(safeLimit, source);
        boolean shouldRefresh = System.currentTimeMillis() - lastRefreshAt >= TimeUnit.MINUTES.toMillis(10);
        if (cachedNews.size() >= Math.min(safeLimit, 10) || (!cachedNews.isEmpty() && !shouldRefresh))
        {
            if (shouldRefresh)
            {
                scheduleRefresh(remoteLoader);
            }
            return buildFeedResult(cachedNews);
        }

        try
        {
            Map<String, Object> remoteBody = remoteLoader.get();
            List<Map<String, Object>> remoteItems = extractRemoteItems(remoteBody);
            lastRefreshAt = System.currentTimeMillis();
            if (remoteItems.isEmpty())
            {
                return cachedNews.isEmpty() ? emptyFeed() : buildFeedResult(cachedNews);
            }
            schedulePersistRemoteItems(remoteItems);
            return remoteItems.size() > cachedNews.size()
                ? normalizeRemoteBody(remoteBody, remoteItems)
                : buildFeedResult(cachedNews);
        }
        catch (Exception ex)
        {
            lastRefreshAt = System.currentTimeMillis();
            if (!cachedNews.isEmpty())
            {
                return buildFeedResult(cachedNews);
            }
            throw ex;
        }
    }

    public Map<String, Object> refreshFeed(int limit, String source, Supplier<Map<String, Object>> remoteLoader)
    {
        int safeLimit = limit > 0 ? limit : 30;
        try
        {
            Map<String, Object> remoteBody = remoteLoader.get();
            List<Map<String, Object>> remoteItems = extractRemoteItems(remoteBody);
            if (!remoteItems.isEmpty())
            {
                persistRemoteItems(remoteItems);
                return normalizeRemoteBody(remoteBody, remoteItems);
            }
        }
        catch (Exception ex)
        {
            log.warn("寮哄埗鍒锋柊璧勮缂撳瓨澶辫触锛岄檷绾ц繑鍥炴暟鎹簱缂撳瓨: {}", ex.getMessage());
        }
        List<BballNews> cachedNews = safeLoadCachedNews(safeLimit, source);
        return cachedNews.isEmpty() ? emptyFeed() : buildFeedResult(cachedNews);
    }

    public int clearExpiredFeed(int retentionDays, String operator)
    {
        int safeRetentionDays = retentionDays > 0 ? retentionDays : 7;
        Calendar calendar = Calendar.getInstance();
        calendar.setTime(DateUtils.getNowDate());
        calendar.add(Calendar.DAY_OF_YEAR, -safeRetentionDays);
        return newsMapper.clearExpiredFeedNews(
            calendar.getTime(),
            StringUtils.defaultIfBlank(operator, SYSTEM_OPERATOR),
            DateUtils.getNowDate()
        );
    }

    public NewsFeedStatusSnapshot getFeedStatus(String source)
    {
        Date publishedAfter = resolvePublishedAfter();
        List<BballNews> latestNews = safeLoadCachedNews(1, source);
        NewsFeedStatusSnapshot snapshot = new NewsFeedStatusSnapshot();
        snapshot.setSource(source);
        snapshot.setCacheHours(FEED_WINDOW_DAYS * 24);
        snapshot.setCachedCount(safeCountCachedNews(source, publishedAfter));
        snapshot.setCacheReady(snapshot.getCachedCount() > 0);
        snapshot.setLatestPublishedTime(resolveLatestPublishedTime(latestNews));
        snapshot.setCachedSources(resolveCachedSources(publishedAfter));
        return snapshot;
    }

    private List<BballNews> safeLoadCachedNews(int limit, String source)
    {
        try
        {
            List<BballNews> newsList = newsMapper.selectRecentFeedNews(source, resolvePublishedAfter(), limit);
            return newsList == null ? Collections.<BballNews>emptyList() : newsList;
        }
        catch (Exception ex)
        {
            log.warn("璇诲彇璧勮缂撳瓨澶辫触锛岄檷绾ц蛋杩滅鎶撳彇: {}", ex.getMessage());
            return Collections.emptyList();
        }
    }

    private int safeCountCachedNews(String source, Date publishedAfter)
    {
        try
        {
            return newsMapper.countRecentFeedNews(source, publishedAfter);
        }
        catch (Exception ex)
        {
            log.warn("缁熻璧勮缂撳瓨鏁伴噺澶辫触锛岄檷绾т娇鐢ㄥ崟鏉℃帰娴? {}", ex.getMessage());
            return safeLoadCachedNews(1, source).size();
        }
    }

    private List<String> resolveCachedSources(Date publishedAfter)
    {
        try
        {
            List<String> sources = newsMapper.selectRecentFeedSources(publishedAfter);
            return sources == null ? Collections.<String>emptyList() : sources;
        }
        catch (Exception ex)
        {
            log.warn("璇诲彇璧勮缂撳瓨鏉ユ簮鍒楄〃澶辫触: {}", ex.getMessage());
            return Collections.emptyList();
        }
    }

    private String resolveLatestPublishedTime(List<BballNews> newsList)
    {
        if (newsList == null || newsList.isEmpty())
        {
            return null;
        }
        BballNews latest = newsList.get(0);
        Date publishedTime = latest.getPublishedTime() != null ? latest.getPublishedTime() : latest.getCreateTime();
        return formatDate(publishedTime);
    }

    private Date resolvePublishedAfter()
    {
        Calendar calendar = Calendar.getInstance();
        calendar.setTime(DateUtils.getNowDate());
        calendar.add(Calendar.DAY_OF_YEAR, -FEED_WINDOW_DAYS);
        return calendar.getTime();
    }

    private Map<String, Object> buildFeedResult(List<BballNews> newsList)
    {
        List<Map<String, Object>> items = new ArrayList<Map<String, Object>>(newsList.size());
        Map<String, Object> sourcesStatus = new LinkedHashMap<String, Object>();
        for (BballNews news : newsList)
        {
            items.add(buildFeedItem(news));
            if (StringUtils.isNotBlank(news.getSource()) && !sourcesStatus.containsKey(news.getSource()))
            {
                sourcesStatus.put(news.getSource(), "ok");
            }
        }
        Map<String, Object> result = new LinkedHashMap<String, Object>();
        result.put("items", items);
        result.put("sources_status", sourcesStatus);
        return result;
    }

    private Map<String, Object> buildFeedItem(BballNews news)
    {
        Map<String, Object> item = new LinkedHashMap<String, Object>();
        item.put("newsId", news.getNewsId());
        item.put("news_id", news.getNewsId());
        item.put("id", StringUtils.defaultIfBlank(news.getExternalNewsId(), String.valueOf(news.getNewsId())));
        item.put("title", news.getTitle());
        item.put("content", news.getContent());
        item.put("cover_img", news.getCoverImg());
        item.put("news_type", news.getNewsType());
        item.put("team_name", news.getTeamName());
        item.put("source", news.getSource());
        item.put("url", news.getUrl());
        item.put("view_count", news.getViewCount() == null ? 0 : news.getViewCount());
        item.put("publish_time", formatDate(news.getPublishedTime() != null ? news.getPublishedTime() : news.getCreateTime()));
        return item;
    }

    private String formatDate(Date date)
    {
        return date == null ? "" : DateUtils.parseDateToStr(DateUtils.YYYY_MM_DD_HH_MM_SS, date);
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> extractRemoteItems(Map<String, Object> remoteBody)
    {
        if (remoteBody == null)
        {
            return Collections.emptyList();
        }
        Object items = remoteBody.get("items");
        if (items instanceof List)
        {
            return (List<Map<String, Object>>) items;
        }
        return Collections.emptyList();
    }

    private void persistRemoteItems(List<Map<String, Object>> remoteItems)
    {
        try
        {
            transactionTemplate.execute(status -> {
                for (Map<String, Object> item : remoteItems)
                {
                    BballNews saved = upsertRemoteItem(item);
                    if (saved != null)
                    {
                        if (saved.getNewsId() != null)
                        {
                            item.put("newsId", saved.getNewsId());
                            item.put("news_id", saved.getNewsId());
                        }
                        syncRemoteItem(item, saved);
                    }
                }
                return null;
            });
        }
        catch (Exception ex)
        {
            log.warn("鎸佷箙鍖栧疄鏃惰祫璁け璐ワ紝缁х画杩斿洖杩滅缁撴灉: {}", ex.getMessage());
        }
    }

    private void scheduleRefresh(Supplier<Map<String, Object>> remoteLoader)
    {
        if (remoteLoader == null || !refreshInFlight.compareAndSet(false, true))
        {
            return;
        }

        CompletableFuture.runAsync(() -> {
            try
            {
                Map<String, Object> remoteBody = remoteLoader.get();
                List<Map<String, Object>> remoteItems = extractRemoteItems(remoteBody);
                if (!remoteItems.isEmpty())
                {
                    persistRemoteItems(copyRemoteItems(remoteItems));
                }
            }
            catch (Exception ex)
            {
                log.warn("异步刷新赛事资讯失败: {}", ex.getMessage());
            }
            finally
            {
                lastRefreshAt = System.currentTimeMillis();
                refreshInFlight.set(false);
            }
        });
    }

    private void schedulePersistRemoteItems(List<Map<String, Object>> remoteItems)
    {
        List<Map<String, Object>> itemsToPersist = copyRemoteItems(remoteItems);
        CompletableFuture.runAsync(() -> persistRemoteItems(itemsToPersist));
    }

    private List<Map<String, Object>> copyRemoteItems(List<Map<String, Object>> remoteItems)
    {
        List<Map<String, Object>> copied = new ArrayList<Map<String, Object>>(remoteItems.size());
        for (Map<String, Object> item : remoteItems)
        {
            copied.add(item == null ? new LinkedHashMap<String, Object>() : new LinkedHashMap<String, Object>(item));
        }
        return copied;
    }

    private BballNews upsertRemoteItem(Map<String, Object> item)
    {
        BballNews existing = findExistingNews(item);
        if (existing == null)
        {
            BballNews news = buildNews(item);
            news.setCreateBy(SYSTEM_OPERATOR);
            news.setCreateTime(DateUtils.getNowDate());
            newsMapper.insertBballNews(news);
            return news;
        }
        applyRemoteFields(existing, item);
        existing.setUpdateBy(SYSTEM_OPERATOR);
        existing.setUpdateTime(DateUtils.getNowDate());
        newsMapper.updateBballNews(existing);
        return existing;
    }

    private BballNews findExistingNews(Map<String, Object> item)
    {
        String url = asString(item.get("url"));
        if (StringUtils.isNotBlank(url))
        {
            BballNews byUrl = newsMapper.selectBballNewsBySourceUrl(url);
            if (byUrl != null)
            {
                return byUrl;
            }
        }
        String externalNewsId = asString(item.get("id"));
        if (StringUtils.isNotBlank(externalNewsId))
        {
            return newsMapper.selectBballNewsByExternalNewsId(externalNewsId);
        }
        return null;
    }

    private BballNews buildNews(Map<String, Object> item)
    {
        BballNews news = new BballNews();
        news.setRecordSource("feed");
        news.setStatus("1");
        news.setIsTop("0");
        news.setViewCount(toInteger(item.get("view_count")));
        applyRemoteFields(news, item);
        return news;
    }

    private void applyRemoteFields(BballNews news, Map<String, Object> item)
    {
        news.setExternalNewsId(asString(item.get("id")));
        news.setTitle(NewsFeedContentSupport.preferLocalizedText(asString(item.get("title")), news.getTitle()));
        news.setContent(NewsFeedContentSupport.preferLocalizedText(asString(item.get("content")), news.getContent()));
        news.setCoverImg(NewsFeedContentSupport.preferCover(asString(item.get("cover_img")), news.getCoverImg()));
        news.setNewsType(StringUtils.defaultIfBlank(asString(item.get("news_type")), "general"));
        news.setTeamName(asString(item.get("team_name")));
        news.setSource(asString(item.get("source")));
        news.setUrl(asString(item.get("url")));
        Integer viewCount = toInteger(item.get("view_count"));
        if (viewCount != null)
        {
            news.setViewCount(viewCount);
        }
        Date publishedTime = parseDate(item.get("publish_time"));
        if (publishedTime != null)
        {
            news.setPublishedTime(publishedTime);
        }
    }

    private void syncRemoteItem(Map<String, Object> item, BballNews news)
    {
        if (item == null || news == null)
        {
            return;
        }
        if (StringUtils.isNotBlank(news.getExternalNewsId()))
        {
            item.put("id", news.getExternalNewsId());
        }
        if (StringUtils.isNotBlank(news.getTitle()))
        {
            item.put("title", news.getTitle());
        }
        if (StringUtils.isNotBlank(news.getContent()))
        {
            item.put("content", news.getContent());
        }
        if (StringUtils.isNotBlank(news.getCoverImg()))
        {
            item.put("cover_img", news.getCoverImg());
        }
        if (StringUtils.isNotBlank(news.getNewsType()))
        {
            item.put("news_type", news.getNewsType());
        }
        if (StringUtils.isNotBlank(news.getTeamName()))
        {
            item.put("team_name", news.getTeamName());
        }
        if (StringUtils.isNotBlank(news.getSource()))
        {
            item.put("source", news.getSource());
        }
        if (StringUtils.isNotBlank(news.getUrl()))
        {
            item.put("url", news.getUrl());
        }
        if (news.getViewCount() != null)
        {
            item.put("view_count", news.getViewCount());
        }
        if (news.getPublishedTime() != null)
        {
            item.put("publish_time", formatDate(news.getPublishedTime()));
        }
    }

    private Map<String, Object> normalizeRemoteBody(Map<String, Object> remoteBody, List<Map<String, Object>> remoteItems)
    {
        Map<String, Object> result = new LinkedHashMap<String, Object>();
        result.put("items", remoteItems);
        Object sourcesStatus = remoteBody == null ? null : remoteBody.get("sources_status");
        result.put("sources_status", sourcesStatus == null ? Collections.emptyMap() : sourcesStatus);
        return result;
    }

    private Map<String, Object> emptyFeed()
    {
        Map<String, Object> result = new LinkedHashMap<String, Object>();
        result.put("items", Collections.emptyList());
        result.put("sources_status", Collections.emptyMap());
        return result;
    }

    private String asString(Object value)
    {
        return value == null ? null : String.valueOf(value);
    }

    private Integer toInteger(Object value)
    {
        if (value instanceof Number)
        {
            return ((Number) value).intValue();
        }
        if (value instanceof String && StringUtils.isNumeric((String) value))
        {
            return Integer.parseInt((String) value);
        }
        return null;
    }

    private Date parseDate(Object value)
    {
        if (value == null)
        {
            return null;
        }
        if (value instanceof Date)
        {
            return (Date) value;
        }
        String text = String.valueOf(value).trim();
        if (StringUtils.isBlank(text))
        {
            return null;
        }
        try
        {
            return Date.from(OffsetDateTime.parse(text).toInstant());
        }
        catch (Exception ignored)
        {
        }
        try
        {
            return Date.from(LocalDateTime.parse(text.replace(" ", "T")).atZone(ZoneId.systemDefault()).toInstant());
        }
        catch (Exception ignored)
        {
        }
        return DateUtils.parseDate(text.replace("T", " "));
    }
}



