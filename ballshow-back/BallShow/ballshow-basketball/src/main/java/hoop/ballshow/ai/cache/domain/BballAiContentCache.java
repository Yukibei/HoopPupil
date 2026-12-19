package hoop.ballshow.ai.cache.domain;

import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.util.Date;

public class BballAiContentCache extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    private Long cacheId;
    private Long userId;
    private String contentType;
    private String bizKey;
    private String matchGroup;
    private String promptText;
    private String promptKeywords;
    private Long sourceRecordId;
    private String contentData;
    private Integer hitCount;
    private Date lastHitTime;
    private Date expireTime;
    private String delFlag;

    public Long getCacheId()
    {
        return cacheId;
    }

    public void setCacheId(Long cacheId)
    {
        this.cacheId = cacheId;
    }

    public Long getUserId()
    {
        return userId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
    }

    public String getContentType()
    {
        return contentType;
    }

    public void setContentType(String contentType)
    {
        this.contentType = contentType;
    }

    public String getBizKey()
    {
        return bizKey;
    }

    public void setBizKey(String bizKey)
    {
        this.bizKey = bizKey;
    }

    public String getMatchGroup()
    {
        return matchGroup;
    }

    public void setMatchGroup(String matchGroup)
    {
        this.matchGroup = matchGroup;
    }

    public String getPromptText()
    {
        return promptText;
    }

    public void setPromptText(String promptText)
    {
        this.promptText = promptText;
    }

    public String getPromptKeywords()
    {
        return promptKeywords;
    }

    public void setPromptKeywords(String promptKeywords)
    {
        this.promptKeywords = promptKeywords;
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

    public Integer getHitCount()
    {
        return hitCount;
    }

    public void setHitCount(Integer hitCount)
    {
        this.hitCount = hitCount;
    }

    public Date getLastHitTime()
    {
        return lastHitTime;
    }

    public void setLastHitTime(Date lastHitTime)
    {
        this.lastHitTime = lastHitTime;
    }

    public Date getExpireTime()
    {
        return expireTime;
    }

    public void setExpireTime(Date expireTime)
    {
        this.expireTime = expireTime;
    }

    public String getDelFlag()
    {
        return delFlag;
    }

    public void setDelFlag(String delFlag)
    {
        this.delFlag = delFlag;
    }

    @Override
    public String toString()
    {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
            .append("cacheId", getCacheId())
            .append("userId", getUserId())
            .append("contentType", getContentType())
            .append("bizKey", getBizKey())
            .append("sourceRecordId", getSourceRecordId())
            .append("hitCount", getHitCount())
            .append("expireTime", getExpireTime())
            .toString();
    }
}
