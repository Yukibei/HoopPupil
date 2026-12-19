package hoop.ballshow.basketball.venue.service.support;

import hoop.ballshow.basketball.venue.domain.BballNews;
import hoop.ballshow.basketball.venue.mapper.BballNewsMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionTemplate;

import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Collections;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NewsFeedPersistenceSupportTest
{
    @Mock
    private BballNewsMapper newsMapper;

    @Mock
    private TransactionTemplate transactionTemplate;

    private NewsFeedPersistenceSupport support;

    @BeforeEach
    void setUp()
    {
        support = new NewsFeedPersistenceSupport(newsMapper, transactionTemplate);
        lenient().doAnswer(invocation -> {
            TransactionCallback<?> callback = invocation.getArgument(0);
            return callback.doInTransaction(null);
        }).when(transactionTemplate).execute(any());
    }

    @Test
    void resolveFeed_shouldReturnCachedItemsWhenRecentDatabaseDataIsEnough()
    {
        when(newsMapper.selectRecentFeedNews(eq("rss_espn"), any(Date.class), eq(2))).thenReturn(Arrays.asList(
            buildNews(1L, "cached-1", "\u5feb\u8239\u6218\u62a5", "rss_espn", "https://espn.test/1", "result", "2026-03-18 10:00:00"),
            buildNews(2L, "cached-2", "\u6e56\u4eba\u9884\u544a", "rss_espn", "https://espn.test/2", "preview", "2026-03-18 09:00:00")
        ));
        Supplier<Map<String, Object>> remoteLoader = mock(Supplier.class);

        Map<String, Object> result = support.resolveFeed(2, "rss_espn", remoteLoader);

        List<?> items = (List<?>) result.get("items");
        assertEquals(2, items.size());
        Map<?, ?> first = (Map<?, ?>) items.get(0);
        assertEquals("\u5feb\u8239\u6218\u62a5", first.get("title"));
        assertEquals("rss_espn", first.get("source"));
        assertEquals("https://espn.test/1", first.get("url"));
        assertNotNull(first.get("publish_time"));
        verifyNoInteractions(remoteLoader);
        verify(transactionTemplate, never()).execute(any());
    }

    @Test
    void resolveFeed_shouldPersistRemoteItemsWhenDatabaseCacheInsufficient()
    {
        when(newsMapper.selectRecentFeedNews(nullable(String.class), any(Date.class), anyInt())).thenReturn(Collections.emptyList());
        BballNews existing = buildNews(9L, "remote-1", "\u65e7\u6807\u9898", "rss_hupu", "https://hupu.test/1", "general", "2026-03-18 08:00:00");
        when(newsMapper.selectBballNewsBySourceUrl("https://hupu.test/1")).thenReturn(existing);
        when(newsMapper.selectBballNewsBySourceUrl("https://hupu.test/2")).thenReturn(null);

        Supplier<Map<String, Object>> remoteLoader = mock(Supplier.class);
        when(remoteLoader.get()).thenReturn(buildRemoteBody());

        Map<String, Object> result = support.resolveFeed(30, null, remoteLoader);

        List<?> items = (List<?>) result.get("items");
        assertEquals(2, items.size());
        Map<?, ?> first = (Map<?, ?>) items.get(0);
        assertEquals(9L, first.get("newsId"));
        verify(remoteLoader).get();
        verify(transactionTemplate).execute(any());
        verify(newsMapper).updateBballNews(argThat(news ->
            Long.valueOf(9L).equals(news.getNewsId())
                && "\u65b0\u6807\u9898".equals(news.getTitle())
                && "rss_hupu".equals(news.getSource())
                && "https://hupu.test/1".equals(news.getUrl())
                && "result".equals(news.getNewsType())
        ));
        verify(newsMapper).insertBballNews(argThat(news ->
            "\u65b0\u589e\u8d44\u8baf".equals(news.getTitle())
                && "rss_sina".equals(news.getSource())
                && "https://hupu.test/2".equals(news.getUrl())
                && "preview".equals(news.getNewsType())
                && "feed".equals(news.getRecordSource())
                && "1".equals(news.getStatus())
        ));
    }

    @Test
    void resolveFeed_shouldFallbackToDatabaseWhenRemoteLoaderFails()
    {
        when(newsMapper.selectRecentFeedNews(eq("rss_yahoo"), any(Date.class), eq(2))).thenReturn(Collections.singletonList(
            buildNews(3L, "cached-3", "\u52c7\u58eb\u8d44\u8baf", "rss_yahoo", "https://yahoo.test/3", "general", "2026-03-18 11:00:00")
        ));
        Supplier<Map<String, Object>> remoteLoader = mock(Supplier.class);
        when(remoteLoader.get()).thenThrow(new RuntimeException("python down"));

        Map<String, Object> result = support.resolveFeed(2, "rss_yahoo", remoteLoader);

        List<?> items = (List<?>) result.get("items");
        assertEquals(1, items.size());
        Map<?, ?> first = (Map<?, ?>) items.get(0);
        assertEquals("\u52c7\u58eb\u8d44\u8baf", first.get("title"));
        assertEquals("rss_yahoo", first.get("source"));
        verify(remoteLoader).get();
        verify(newsMapper, never()).insertBballNews(any(BballNews.class));
    }

    @Test
    void refreshFeed_shouldBypassCacheAndPersistRemoteItems()
    {
        BballNews existing = buildNews(11L, "remote-refresh-1", "\u65e7\u8d44\u8baf", "rss_hupu", "https://refresh.test/1", "general", "2026-03-18 08:00:00");
        when(newsMapper.selectBballNewsBySourceUrl("https://refresh.test/1")).thenReturn(existing);
        when(newsMapper.selectBballNewsBySourceUrl("https://refresh.test/2")).thenReturn(null);

        Supplier<Map<String, Object>> remoteLoader = mock(Supplier.class);
        when(remoteLoader.get()).thenReturn(buildRefreshRemoteBody());

        Map<String, Object> result = support.refreshFeed(20, "rss_hupu", remoteLoader);

        List<?> items = (List<?>) result.get("items");
        assertEquals(2, items.size());
        verify(remoteLoader).get();
        verify(newsMapper, never()).selectRecentFeedNews(any(), any(Date.class), anyInt());
        verify(newsMapper).updateBballNews(argThat(news ->
            Long.valueOf(11L).equals(news.getNewsId())
                && "\u5237\u65b0\u540e\u7684\u8d44\u8baf".equals(news.getTitle())
        ));
        verify(newsMapper).insertBballNews(argThat(news ->
            "\u65b0\u589e\u9884\u70ed\u8d44\u8baf".equals(news.getTitle())
                && "feed".equals(news.getRecordSource())
        ));
    }

    @Test
    void resolveFeed_shouldReturnPersistedLocalizedFieldsInResponse()
    {
        when(newsMapper.selectRecentFeedNews(nullable(String.class), any(Date.class), anyInt())).thenReturn(Collections.emptyList());

        BballNews existing = buildNews(
            21L,
            "remote-localized-1",
            "\u5df2\u843d\u5e93\u4e2d\u6587\u6807\u9898",
            "rss_yahoo",
            "https://localized.test/1",
            "general",
            "2026-03-19 10:00:00"
        );
        existing.setContent("\u5df2\u843d\u5e93\u4e2d\u6587\u6458\u8981");
        existing.setCoverImg("https://img.test/existing-cover.jpg");
        when(newsMapper.selectBballNewsBySourceUrl("https://localized.test/1")).thenReturn(existing);

        Supplier<Map<String, Object>> remoteLoader = mock(Supplier.class);
        Map<String, Object> remoteBody = new LinkedHashMap<String, Object>();
        remoteBody.put("sources_status", Collections.singletonMap("rss_yahoo", "ok"));
        remoteBody.put("items", Collections.singletonList(
            buildRemoteItem(
                "remote-localized-1",
                "English remote headline",
                "English remote summary",
                "rss_yahoo",
                "https://localized.test/1",
                "general",
                "2026-03-19T10:00:00",
                ""
            )
        ));
        when(remoteLoader.get()).thenReturn(remoteBody);

        Map<String, Object> result = support.resolveFeed(10, null, remoteLoader);

        List<?> items = (List<?>) result.get("items");
        assertEquals(1, items.size());
        Map<?, ?> first = (Map<?, ?>) items.get(0);
        assertEquals("\u5df2\u843d\u5e93\u4e2d\u6587\u6807\u9898", first.get("title"));
        assertEquals("\u5df2\u843d\u5e93\u4e2d\u6587\u6458\u8981", first.get("content"));
        assertEquals("https://img.test/existing-cover.jpg", first.get("cover_img"));
        assertEquals(21L, first.get("newsId"));
        verify(newsMapper).updateBballNews(argThat(news ->
            Long.valueOf(21L).equals(news.getNewsId())
                && "\u5df2\u843d\u5e93\u4e2d\u6587\u6807\u9898".equals(news.getTitle())
                && "\u5df2\u843d\u5e93\u4e2d\u6587\u6458\u8981".equals(news.getContent())
                && "https://img.test/existing-cover.jpg".equals(news.getCoverImg())
        ));
    }

    @Test
    void clearExpiredFeed_shouldDelegateMapperWithSafeRetentionDays()
    {
        when(newsMapper.clearExpiredFeedNews(any(Date.class), eq("system"), any(Date.class))).thenReturn(3);

        int affected = support.clearExpiredFeed(0, "system");

        assertEquals(3, affected);
        verify(newsMapper).clearExpiredFeedNews(any(Date.class), eq("system"), any(Date.class));
    }

    @Test
    void getFeedStatus_shouldSummarizeRecentCacheState() throws Exception
    {
        when(newsMapper.selectRecentFeedNews(eq("rss_espn"), any(Date.class), eq(1))).thenReturn(Collections.singletonList(
            buildNews(5L, "cached-status-1", "\u592a\u9633\u6218\u62a5", "rss_espn", "https://espn.test/status", "result", "2026-03-18 12:00:00")
        ));
        when(newsMapper.countRecentFeedNews(eq("rss_espn"), any(Date.class))).thenReturn(1);
        when(newsMapper.selectRecentFeedSources(any(Date.class))).thenReturn(Collections.singletonList("rss_espn"));

        Object status = support.getClass()
            .getMethod("getFeedStatus", String.class)
            .invoke(support, "rss_espn");

        assertEquals("rss_espn", readProperty(status, "source"));
        assertEquals(1, readProperty(status, "cachedCount"));
        assertEquals(14 * 24, readProperty(status, "cacheHours"));
        assertEquals(true, readProperty(status, "cacheReady"));
        assertTrue(String.valueOf(readProperty(status, "latestPublishedTime")).startsWith("2026-03-18"));
    }

    private Map<String, Object> buildRemoteBody()
    {
        Map<String, Object> body = new LinkedHashMap<String, Object>();
        body.put("sources_status", Collections.singletonMap("rss_hupu", "ok"));
        body.put("items", Arrays.asList(
            buildRemoteItem("remote-1", "\u65b0\u6807\u9898", "\u65b0\u5185\u5bb9", "rss_hupu", "https://hupu.test/1", "result", "2026-03-18T12:00:00", "https://img.test/1.jpg"),
            buildRemoteItem("remote-2", "\u65b0\u589e\u8d44\u8baf", "\u65b0\u589e\u5185\u5bb9", "rss_sina", "https://hupu.test/2", "preview", "2026-03-18T13:30:00", "https://img.test/2.jpg")
        ));
        return body;
    }

    private Map<String, Object> buildRefreshRemoteBody()
    {
        Map<String, Object> body = new LinkedHashMap<String, Object>();
        body.put("sources_status", Collections.singletonMap("rss_hupu", "ok"));
        body.put("items", Arrays.asList(
            buildRemoteItem("remote-refresh-1", "\u5237\u65b0\u540e\u7684\u8d44\u8baf", "\u5237\u65b0\u5185\u5bb9", "rss_hupu", "https://refresh.test/1", "result", "2026-03-19T08:30:00", "https://img.test/r1.jpg"),
            buildRemoteItem("remote-refresh-2", "\u65b0\u589e\u9884\u70ed\u8d44\u8baf", "\u65b0\u589e\u5185\u5bb9", "rss_hupu", "https://refresh.test/2", "preview", "2026-03-19T09:00:00", "https://img.test/r2.jpg")
        ));
        return body;
    }

    private Map<String, Object> buildRemoteItem(
        String id,
        String title,
        String content,
        String source,
        String url,
        String newsType,
        String publishTime,
        String coverImg)
    {
        Map<String, Object> item = new LinkedHashMap<String, Object>();
        item.put("id", id);
        item.put("title", title);
        item.put("content", content);
        item.put("source", source);
        item.put("url", url);
        item.put("news_type", newsType);
        item.put("publish_time", publishTime);
        item.put("cover_img", coverImg);
        item.put("view_count", 0);
        return item;
    }

    private BballNews buildNews(
        Long newsId,
        String externalNewsId,
        String title,
        String source,
        String url,
        String newsType,
        String publishTime)
    {
        BballNews news = new BballNews();
        news.setNewsId(newsId);
        news.setExternalNewsId(externalNewsId);
        news.setTitle(title);
        news.setSource(source);
        news.setUrl(url);
        news.setNewsType(newsType);
        news.setStatus("1");
        news.setViewCount(0);
        news.setPublishedTime(parseDate(publishTime));
        news.setCreateTime(parseDate(publishTime));
        return news;
    }

    private Date parseDate(String text)
    {
        try
        {
            return new SimpleDateFormat("yyyy-MM-dd HH:mm:ss").parse(text);
        }
        catch (Exception e)
        {
            throw new RuntimeException(e);
        }
    }

    private Object readProperty(Object target, String propertyName) throws Exception
    {
        String getter = "get" + Character.toUpperCase(propertyName.charAt(0)) + propertyName.substring(1);
        return target.getClass().getMethod(getter).invoke(target);
    }
}
