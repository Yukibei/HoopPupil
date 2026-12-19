package hoop.ballshow.ai.shot.domain;

import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 投篮 AI 分析任务对象 bball_shot_analysis_task
 *
 * @author ballshow
 */
public class BballShotAnalysisTask extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    private Long taskId;
    private Long userId;
    private Long matchId;
    @Excel(name = "赛季")
    private String season;
    @Excel(name = "视频路径")
    private String videoUrl;
    private Integer frameInterval;
    /** 0待处理 1分析中 2已完成 3失败 */
    private String status;
    private Integer totalShots;
    private Integer clusterCount;
    private Integer confirmed;
    private String errorMsg;
    private Integer costSeconds;
    private String delFlag;

    public Long getTaskId() { return taskId; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getMatchId() { return matchId; }
    public void setMatchId(Long matchId) { this.matchId = matchId; }
    public String getSeason() { return season; }
    public void setSeason(String season) { this.season = season; }
    public String getVideoUrl() { return videoUrl; }
    public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }
    public Integer getFrameInterval() { return frameInterval; }
    public void setFrameInterval(Integer frameInterval) { this.frameInterval = frameInterval; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Integer getTotalShots() { return totalShots; }
    public void setTotalShots(Integer totalShots) { this.totalShots = totalShots; }
    public Integer getClusterCount() { return clusterCount; }
    public void setClusterCount(Integer clusterCount) { this.clusterCount = clusterCount; }
    public Integer getConfirmed() { return confirmed; }
    public void setConfirmed(Integer confirmed) { this.confirmed = confirmed; }
    public String getErrorMsg() { return errorMsg; }
    public void setErrorMsg(String errorMsg) { this.errorMsg = errorMsg; }
    public Integer getCostSeconds() { return costSeconds; }
    public void setCostSeconds(Integer costSeconds) { this.costSeconds = costSeconds; }
    public String getDelFlag() { return delFlag; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }

    @Override
    public String toString()
    {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("taskId", getTaskId())
                .append("userId", getUserId())
                .append("matchId", getMatchId())
                .append("season", getSeason())
                .append("videoUrl", getVideoUrl())
                .append("frameInterval", getFrameInterval())
                .append("status", getStatus())
                .append("totalShots", getTotalShots())
                .append("clusterCount", getClusterCount())
                .append("confirmed", getConfirmed())
                .append("errorMsg", getErrorMsg())
                .append("costSeconds", getCostSeconds())
                .append("createTime", getCreateTime())
                .toString();
    }
}
