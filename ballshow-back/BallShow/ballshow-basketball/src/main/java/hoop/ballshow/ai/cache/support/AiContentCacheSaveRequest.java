package hoop.ballshow.ai.cache.support;

import java.util.Date;

public class AiContentCacheSaveRequest
{
    private Long userId;
    private String contentType;
    private String bizKey;
    private String matchGroup;
    private String promptText;
    private Long sourceRecordId;
    private String contentData;
    private Date expireTime;
    private String operator;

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

    public Date getExpireTime()
    {
        return expireTime;
    }

    public void setExpireTime(Date expireTime)
    {
        this.expireTime = expireTime;
    }

    public String getOperator()
    {
        return operator;
    }

    public void setOperator(String operator)
    {
        this.operator = operator;
    }
}
