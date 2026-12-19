package hoop.ballshow.reid.domain;

import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 视频流ReID检索任务对象 bball_reid_video_task
 *
 * @author ballshow
 * @date 2026-03-09
 */
public class BballReidVideoTask extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 任务ID */
    private Long taskId;

    /** 提交用户ID */
    private Long userId;

    /** 视频存储路径 */
    @Excel(name = "视频路径")
    private String videoUrl;

    /** 原始文件名 */
    @Excel(name = "文件名")
    private String videoName;

    /** 视频时长(秒) */
    @Excel(name = "时长(秒)")
    private Integer durationSec;

    /** 抽帧间隔(每N帧抽1帧) */
    private Integer frameInterval;

    /** 总抽帧数 */
    private Integer totalFrames;

    /** 已处理帧数 */
    private Integer processedFrames;

    /** 状态：0排队 1处理中 2完成 3失败 */
    @Excel(name = "状态", readConverterExp = "0=排队,1=处理中,2=完成,3=失败")
    private String status;

    /** 失败原因 */
    private String errorMsg;

    /** 删除标志 */
    private String delFlag;

    /** 进度百分比（非数据库字段，计算得出） */
    private Integer progress;

    public Long getTaskId() { return taskId; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getVideoUrl() { return videoUrl; }
    public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }

    public String getVideoName() { return videoName; }
    public void setVideoName(String videoName) { this.videoName = videoName; }

    public Integer getDurationSec() { return durationSec; }
    public void setDurationSec(Integer durationSec) { this.durationSec = durationSec; }

    public Integer getFrameInterval() { return frameInterval; }
    public void setFrameInterval(Integer frameInterval) { this.frameInterval = frameInterval; }

    public Integer getTotalFrames() { return totalFrames; }
    public void setTotalFrames(Integer totalFrames) { this.totalFrames = totalFrames; }

    public Integer getProcessedFrames() { return processedFrames; }
    public void setProcessedFrames(Integer processedFrames) { this.processedFrames = processedFrames; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getErrorMsg() { return errorMsg; }
    public void setErrorMsg(String errorMsg) { this.errorMsg = errorMsg; }

    public String getDelFlag() { return delFlag; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }

    public Integer getProgress() { return progress; }
    public void setProgress(Integer progress) { this.progress = progress; }

    @Override
    public String toString()
    {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("taskId", getTaskId())
                .append("userId", getUserId())
                .append("videoUrl", getVideoUrl())
                .append("videoName", getVideoName())
                .append("durationSec", getDurationSec())
                .append("frameInterval", getFrameInterval())
                .append("totalFrames", getTotalFrames())
                .append("processedFrames", getProcessedFrames())
                .append("status", getStatus())
                .append("errorMsg", getErrorMsg())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .toString();
    }
}
