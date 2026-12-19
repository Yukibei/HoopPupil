package hoop.ballshow.ai.cache.support;

public class AiContentCacheLookup
{
    private Long userId;
    private String contentType;
    private String bizKey;
    private String matchGroup;
    private String promptText;
    private boolean similarityEnabled;
    private int candidateLimit = 20;
    private double similarityThreshold = 0.45D;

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

    public boolean isSimilarityEnabled()
    {
        return similarityEnabled;
    }

    public void setSimilarityEnabled(boolean similarityEnabled)
    {
        this.similarityEnabled = similarityEnabled;
    }

    public int getCandidateLimit()
    {
        return candidateLimit;
    }

    public void setCandidateLimit(int candidateLimit)
    {
        this.candidateLimit = candidateLimit;
    }

    public double getSimilarityThreshold()
    {
        return similarityThreshold;
    }

    public void setSimilarityThreshold(double similarityThreshold)
    {
        this.similarityThreshold = similarityThreshold;
    }
}
