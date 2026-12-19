package hoop.ballshow.reid.domain;

import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * ReID检索任务对象 bball_reid_task
 *
 * @author ballshow
 * @date 2026-03-03
 */
public class BballReidTask extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 任务ID */
    private Long taskId;

    /** 发起用户ID */
    private Long userId;

    /** 关联比赛ID */
    private Long matchId;

    /** 查询图片路径 */
    @Excel(name = "查询图片")
    private String queryImgUrl;

    /** 返回结果数量 */
    private Integer topK;

    /** 状态：0处理中 1成功 2失败 */
    @Excel(name = "状态", readConverterExp = "0=处理中,1=成功,2=失败")
    private String status;

    /** 算法返回完整JSON */
    private String resultJson;

    /** 识别出的球员ID */
    private Long matchedPlayerId;

    /** 算法耗时(毫秒) */
    @Excel(name = "耗时(ms)")
    private Integer costMs;

    /** 失败原因 */
    private String errorMsg;

    public Long getTaskId()
    {
        return taskId;
    }

    public void setTaskId(Long taskId)
    {
        this.taskId = taskId;
    }

    public Long getUserId()
    {
        return userId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
    }

    public Long getMatchId()
    {
        return matchId;
    }

    public void setMatchId(Long matchId)
    {
        this.matchId = matchId;
    }

    public String getQueryImgUrl()
    {
        return queryImgUrl;
    }

    public void setQueryImgUrl(String queryImgUrl)
    {
        this.queryImgUrl = queryImgUrl;
    }

    public Integer getTopK()
    {
        return topK;
    }

    public void setTopK(Integer topK)
    {
        this.topK = topK;
    }

    public String getStatus()
    {
        return status;
    }

    public void setStatus(String status)
    {
        this.status = status;
    }

    public String getResultJson()
    {
        return resultJson;
    }

    public void setResultJson(String resultJson)
    {
        this.resultJson = resultJson;
    }

    public Long getMatchedPlayerId()
    {
        return matchedPlayerId;
    }

    public void setMatchedPlayerId(Long matchedPlayerId)
    {
        this.matchedPlayerId = matchedPlayerId;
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

    @Override
    public String toString()
    {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("taskId", getTaskId())
                .append("userId", getUserId())
                .append("matchId", getMatchId())
                .append("queryImgUrl", getQueryImgUrl())
                .append("topK", getTopK())
                .append("status", getStatus())
                .append("matchedPlayerId", getMatchedPlayerId())
                .append("costMs", getCostMs())
                .append("errorMsg", getErrorMsg())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .append("updateBy", getUpdateBy())
                .append("updateTime", getUpdateTime())
                .toString();
    }
}
