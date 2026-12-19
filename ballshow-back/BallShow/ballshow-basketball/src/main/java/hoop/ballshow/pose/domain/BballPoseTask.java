package hoop.ballshow.pose.domain;

import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.math.BigDecimal;

/**
 * 姿态分析任务对象 bball_pose_task
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class BballPoseTask extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 任务ID */
    private Long taskId;

    /** 用户ID */
    private Long userId;

    /** 任务类型: analyze/match */
    @Excel(name = "任务类型", readConverterExp = "analyze=动作分析,match=姿态匹配")
    private String taskType;

    /** 上传图片路径 */
    @Excel(name = "图片路径")
    private String imageUrl;

    /** 状态: 0处理中 1成功 2失败 */
    @Excel(name = "状态", readConverterExp = "0=处理中,1=成功,2=失败")
    private String status;

    /** 识别动作类型: shoot/dribble/pass/defend/layup/dunk */
    @Excel(name = "动作类型")
    private String actionType;

    /** 动作评分 0-100 */
    @Excel(name = "动作评分")
    private BigDecimal actionScore;

    /** 17关键点坐标JSON */
    private String keypointsJson;

    /** 球星匹配结果JSON(top3) */
    private String matchResult;

    /** 处理耗时(ms) */
    @Excel(name = "耗时(ms)")
    private Integer costMs;

    /** 错误信息 */
    private String errorMsg;

    /** 输入类型 image/video */
    @Excel(name = "输入类型")
    private String inputType;

    /** 视频路径 */
    private String videoUrl;

    /** 视频时长（秒） */
    private Integer videoDuration;

    /** 关键帧JSON */
    private String keyFramesJson;

    /** 技术分 0-100 */
    @Excel(name = "技术分")
    private BigDecimal techScore;

    /** 安全分 0-100 */
    @Excel(name = "安全分")
    private BigDecimal safetyScore;

    /** 综合分 0-100 */
    @Excel(name = "综合分")
    private BigDecimal finalScore;

    /** 分阶段分析JSON */
    private String stageAnalysisJson;

    /** 安全诊断JSON */
    private String safetyDiagnosisJson;

    /** LLM建议 */
    private String llmAdvice;

    /** LLM模型 */
    private String llmModel;

    /** PDF报告路径 */
    private String reportUrl;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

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

    public String getTaskType()
    {
        return taskType;
    }

    public void setTaskType(String taskType)
    {
        this.taskType = taskType;
    }

    public String getImageUrl()
    {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl)
    {
        this.imageUrl = imageUrl;
    }

    public String getStatus()
    {
        return status;
    }

    public void setStatus(String status)
    {
        this.status = status;
    }

    public String getActionType()
    {
        return actionType;
    }

    public void setActionType(String actionType)
    {
        this.actionType = actionType;
    }

    public BigDecimal getActionScore()
    {
        return actionScore;
    }

    public void setActionScore(BigDecimal actionScore)
    {
        this.actionScore = actionScore;
    }

    public String getKeypointsJson()
    {
        return keypointsJson;
    }

    public void setKeypointsJson(String keypointsJson)
    {
        this.keypointsJson = keypointsJson;
    }

    public String getMatchResult()
    {
        return matchResult;
    }

    public void setMatchResult(String matchResult)
    {
        this.matchResult = matchResult;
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

    public String getInputType()
    {
        return inputType;
    }

    public void setInputType(String inputType)
    {
        this.inputType = inputType;
    }

    public String getVideoUrl()
    {
        return videoUrl;
    }

    public void setVideoUrl(String videoUrl)
    {
        this.videoUrl = videoUrl;
    }

    public Integer getVideoDuration()
    {
        return videoDuration;
    }

    public void setVideoDuration(Integer videoDuration)
    {
        this.videoDuration = videoDuration;
    }

    public String getKeyFramesJson()
    {
        return keyFramesJson;
    }

    public void setKeyFramesJson(String keyFramesJson)
    {
        this.keyFramesJson = keyFramesJson;
    }

    public BigDecimal getTechScore()
    {
        return techScore;
    }

    public void setTechScore(BigDecimal techScore)
    {
        this.techScore = techScore;
    }

    public BigDecimal getSafetyScore()
    {
        return safetyScore;
    }

    public void setSafetyScore(BigDecimal safetyScore)
    {
        this.safetyScore = safetyScore;
    }

    public BigDecimal getFinalScore()
    {
        return finalScore;
    }

    public void setFinalScore(BigDecimal finalScore)
    {
        this.finalScore = finalScore;
    }

    public String getStageAnalysisJson()
    {
        return stageAnalysisJson;
    }

    public void setStageAnalysisJson(String stageAnalysisJson)
    {
        this.stageAnalysisJson = stageAnalysisJson;
    }

    public String getSafetyDiagnosisJson()
    {
        return safetyDiagnosisJson;
    }

    public void setSafetyDiagnosisJson(String safetyDiagnosisJson)
    {
        this.safetyDiagnosisJson = safetyDiagnosisJson;
    }

    public String getLlmAdvice()
    {
        return llmAdvice;
    }

    public void setLlmAdvice(String llmAdvice)
    {
        this.llmAdvice = llmAdvice;
    }

    public String getLlmModel()
    {
        return llmModel;
    }

    public void setLlmModel(String llmModel)
    {
        this.llmModel = llmModel;
    }

    public String getReportUrl()
    {
        return reportUrl;
    }

    public void setReportUrl(String reportUrl)
    {
        this.reportUrl = reportUrl;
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
                .append("taskId", getTaskId())
                .append("userId", getUserId())
                .append("taskType", getTaskType())
                .append("inputType", getInputType())
                .append("imageUrl", getImageUrl())
                .append("status", getStatus())
                .append("actionType", getActionType())
                .append("actionScore", getActionScore())
                .append("techScore", getTechScore())
                .append("safetyScore", getSafetyScore())
                .append("finalScore", getFinalScore())
                .append("costMs", getCostMs())
                .append("errorMsg", getErrorMsg())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .toString();
    }
}
