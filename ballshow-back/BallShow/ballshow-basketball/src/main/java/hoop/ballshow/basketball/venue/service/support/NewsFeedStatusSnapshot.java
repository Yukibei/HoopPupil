package hoop.ballshow.basketball.venue.service.support;

import java.util.Collections;
import java.util.List;

/**
 * 赛事资讯缓存状态快照。
 */
public class NewsFeedStatusSnapshot
{
    private String source;
    private int cachedCount;
    private int cacheHours;
    private Boolean cacheReady;
    private String latestPublishedTime;
    private List<String> cachedSources = Collections.emptyList();

    public String getSource()
    {
        return source;
    }

    public void setSource(String source)
    {
        this.source = source;
    }

    public int getCachedCount()
    {
        return cachedCount;
    }

    public void setCachedCount(int cachedCount)
    {
        this.cachedCount = cachedCount;
    }

    public int getCacheHours()
    {
        return cacheHours;
    }

    public void setCacheHours(int cacheHours)
    {
        this.cacheHours = cacheHours;
    }

    public Boolean getCacheReady()
    {
        return cacheReady;
    }

    public void setCacheReady(Boolean cacheReady)
    {
        this.cacheReady = cacheReady;
    }

    public String getLatestPublishedTime()
    {
        return latestPublishedTime;
    }

    public void setLatestPublishedTime(String latestPublishedTime)
    {
        this.latestPublishedTime = latestPublishedTime;
    }

    public List<String> getCachedSources()
    {
        return cachedSources;
    }

    public void setCachedSources(List<String> cachedSources)
    {
        this.cachedSources = cachedSources == null ? Collections.<String>emptyList() : cachedSources;
    }
}
