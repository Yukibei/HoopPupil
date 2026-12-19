package hoop.ballshow.ai.cache.support;

public class AiContentCacheHit
{
    private Long cacheId;
    private Long sourceRecordId;
    private String contentData;

    public AiContentCacheHit()
    {
    }

    public AiContentCacheHit(Long cacheId, Long sourceRecordId, String contentData)
    {
        this.cacheId = cacheId;
        this.sourceRecordId = sourceRecordId;
        this.contentData = contentData;
    }

    public Long getCacheId()
    {
        return cacheId;
    }

    public void setCacheId(Long cacheId)
    {
        this.cacheId = cacheId;
    }

    public Long getSourceRecordId()
    {
        return sourceRecordId;
    }

    public void setSourceRecordId(Long sourceRecordId)
    {
        this.sourceRecordId = sourceRecordId;
    }

    public String getContentData()
    {
        return contentData;
    }

    public void setContentData(String contentData)
    {
        this.contentData = contentData;
    }
}
