package hoop.ballshow.ai.clip.domain;

import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.util.Date;

public class BballClipTask extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    private Long taskId;
    private Long userId;
    private String clipType;
    private String title;
    private String inputVideoUrl;
    private String pythonInputPath;
    private String cachePath;
    private String outputVideoUrl;
    private String coverUrl;
    private String configJson;
    /** 用户在工作室模式下编辑中的草稿配置 JSON,与 configJson 区分(快速模式不写) */
    private String editConfigJson;
    private String eventsJson;
    /** 复用来源任务 ID(如 reid-video 任务),供工作室"reuse"接口使用 */
    private Long reusedFromTaskId;
    private String status;
    private String phase;
    private Integer progress;
    private Integer segmentCount;
    private Integer eventCount;
    private Integer costSeconds;
    private String errorMsg;
    private String delFlag;
    /** 是否为已归档草稿(24h 未活动的 editing 任务由定时任务标记为 1) */
    private Integer isDraft;
    /** 归档为草稿的时间 */
    private Date draftArchivedAt;

    public Long getTaskId() { return taskId; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getClipType() { return clipType; }
    public void setClipType(String clipType) { this.clipType = clipType; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getInputVideoUrl() { return inputVideoUrl; }
    public void setInputVideoUrl(String inputVideoUrl) { this.inputVideoUrl = inputVideoUrl; }
    public String getPythonInputPath() { return pythonInputPath; }
    public void setPythonInputPath(String pythonInputPath) { this.pythonInputPath = pythonInputPath; }
    public String getCachePath() { return cachePath; }
    public void setCachePath(String cachePath) { this.cachePath = cachePath; }
    public String getOutputVideoUrl() { return outputVideoUrl; }
    public void setOutputVideoUrl(String outputVideoUrl) { this.outputVideoUrl = outputVideoUrl; }
    public String getCoverUrl() { return coverUrl; }
    public void setCoverUrl(String coverUrl) { this.coverUrl = coverUrl; }
    public String getConfigJson() { return configJson; }
    public void setConfigJson(String configJson) { this.configJson = configJson; }
    public String getEditConfigJson() { return editConfigJson; }
    public void setEditConfigJson(String editConfigJson) { this.editConfigJson = editConfigJson; }
    public String getEventsJson() { return eventsJson; }
    public void setEventsJson(String eventsJson) { this.eventsJson = eventsJson; }
    public Long getReusedFromTaskId() { return reusedFromTaskId; }
    public void setReusedFromTaskId(Long reusedFromTaskId) { this.reusedFromTaskId = reusedFromTaskId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getPhase() { return phase; }
    public void setPhase(String phase) { this.phase = phase; }
    public Integer getProgress() { return progress; }
    public void setProgress(Integer progress) { this.progress = progress; }
    public Integer getSegmentCount() { return segmentCount; }
    public void setSegmentCount(Integer segmentCount) { this.segmentCount = segmentCount; }
    public Integer getEventCount() { return eventCount; }
    public void setEventCount(Integer eventCount) { this.eventCount = eventCount; }
    public Integer getCostSeconds() { return costSeconds; }
    public void setCostSeconds(Integer costSeconds) { this.costSeconds = costSeconds; }
    public String getErrorMsg() { return errorMsg; }
    public void setErrorMsg(String errorMsg) { this.errorMsg = errorMsg; }
    public String getDelFlag() { return delFlag; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public Integer getIsDraft() { return isDraft; }
    public void setIsDraft(Integer isDraft) { this.isDraft = isDraft; }
    public Date getDraftArchivedAt() { return draftArchivedAt; }
    public void setDraftArchivedAt(Date draftArchivedAt) { this.draftArchivedAt = draftArchivedAt; }

    @Override
    public String toString()
    {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
            .append("taskId", getTaskId())
            .append("userId", getUserId())
            .append("clipType", getClipType())
            .append("title", getTitle())
            .append("status", getStatus())
            .append("phase", getPhase())
            .append("progress", getProgress())
            .append("segmentCount", getSegmentCount())
            .append("eventCount", getEventCount())
            .append("costSeconds", getCostSeconds())
            .append("isDraft", getIsDraft())
            .append("reusedFromTaskId", getReusedFromTaskId())
            .append("createTime", getCreateTime())
            .toString();
    }
}
