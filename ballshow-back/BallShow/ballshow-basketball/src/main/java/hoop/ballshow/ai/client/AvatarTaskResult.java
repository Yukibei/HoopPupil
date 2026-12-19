package hoop.ballshow.ai.client;

/**
 * AI头像任务结果
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class AvatarTaskResult
{
    private String externalTaskId;
    private String status;
    private String resultImgUrl;
    private Integer costMs;
    private String errorMsg;

    public String getExternalTaskId()
    {
        return externalTaskId;
    }

    public void setExternalTaskId(String externalTaskId)
    {
        this.externalTaskId = externalTaskId;
    }

    public String getStatus()
    {
        return status;
    }

    public void setStatus(String status)
    {
        this.status = status;
    }

    public String getResultImgUrl()
    {
        return resultImgUrl;
    }

    public void setResultImgUrl(String resultImgUrl)
    {
        this.resultImgUrl = resultImgUrl;
    }

    public Integer getCostMs()
    {
        return costMs;
    }

    public void setCostMs(Integer costMs)
    {
        this.costMs = costMs;
    }

    public String getErrorMsg()
    {
        return errorMsg;
    }

    public void setErrorMsg(String errorMsg)
    {
        this.errorMsg = errorMsg;
    }
}
