package hoop.ballshow.scout.domain;

import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.math.BigDecimal;

/**
 * 球探报告对象 bball_scout_report
 *
 * @author ballshow
 * @date 2026-03-15
 */
public class BballScoutReport extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 报告ID */
    private Long reportId;

    /** 关联姿态任务ID */
    private Long taskId;

    /** 用户ID */
    private Long userId;

    /** 上传图片路径 */
    private String imageUrl;

    /** 身体素质评分 */
    @Excel(name = "身体素质评分")
    private BigDecimal bodyScore;

    /** 技术评分 */
    @Excel(name = "技术评分")
    private BigDecimal techScore;

    /** 球风匹配评分 */
    @Excel(name = "球风匹配评分")
    private BigDecimal styleScore;

    /** 综合场上评分 */
    @Excel(name = "综合场上评分")
    private BigDecimal courtScore;

    /** 最终综合评分 */
    @Excel(name = "最终综合评分")
    private BigDecimal finalScore;

    /** 预估身高(cm) */
    private BigDecimal estHeightCm;

    /** 预估臂展(cm) */
    private BigDecimal estWingspanCm;

    /** 身体类型 */
    @Excel(name = "身体类型")
    private String bodyType;

    /** 最相似球星Top3 JSON */
    private String topStarsJson;

    /** 球风标签 */
    @Excel(name = "球风标签")
    private String styleTags;

    /** 能力标签 */
    @Excel(name = "能力标签")
    private String abilityTags;

    /** LLM综合评价 */
    private String llmEvaluation;

    /** 使用的LLM模型名称 */
    private String llmModel;

    /** 报告PDF/HTML路径 */
    private String reportUrl;

    /** 处理耗时(ms) */
    private Integer costMs;

    /** 错误信息 */
    private String errorMsg;

    /** 状态: 0生成中 1已完成 2失败 */
    @Excel(name = "状态", readConverterExp = "0=生成中,1=已完成,2=失败")
    private String status;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

    public Long getReportId()
    {
        return reportId;
    }

    public void setReportId(Long reportId)
    {
        this.reportId = reportId;
    }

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

    public String getImageUrl()
    {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl)
    {
        this.imageUrl = imageUrl;
    }

    public BigDecimal getBodyScore()
    {
        return bodyScore;
    }

    public void setBodyScore(BigDecimal bodyScore)
    {
        this.bodyScore = bodyScore;
    }

    public BigDecimal getTechScore()
    {
        return techScore;
    }

    public void setTechScore(BigDecimal techScore)
    {
        this.techScore = techScore;
    }

    public BigDecimal getStyleScore()
    {
        return styleScore;
    }

    public void setStyleScore(BigDecimal styleScore)
    {
        this.styleScore = styleScore;
    }

    public BigDecimal getCourtScore()
    {
        return courtScore;
    }

    public void setCourtScore(BigDecimal courtScore)
    {
        this.courtScore = courtScore;
    }

    public BigDecimal getFinalScore()
    {
        return finalScore;
    }

    public void setFinalScore(BigDecimal finalScore)
    {
        this.finalScore = finalScore;
    }

    public BigDecimal getEstHeightCm()
    {
        return estHeightCm;
    }

    public void setEstHeightCm(BigDecimal estHeightCm)
    {
        this.estHeightCm = estHeightCm;
    }

    public BigDecimal getEstWingspanCm()
    {
        return estWingspanCm;
    }

    public void setEstWingspanCm(BigDecimal estWingspanCm)
    {
        this.estWingspanCm = estWingspanCm;
    }

    public String getBodyType()
    {
        return bodyType;
    }

    public void setBodyType(String bodyType)
    {
        this.bodyType = bodyType;
    }

    public String getTopStarsJson()
    {
        return topStarsJson;
    }

    public void setTopStarsJson(String topStarsJson)
    {
        this.topStarsJson = topStarsJson;
    }

    public String getStyleTags()
    {
        return styleTags;
    }

    public void setStyleTags(String styleTags)
    {
        this.styleTags = styleTags;
    }

    public String getAbilityTags()
    {
        return abilityTags;
    }

    public void setAbilityTags(String abilityTags)
    {
        this.abilityTags = abilityTags;
    }

    public String getLlmEvaluation()
    {
        return llmEvaluation;
    }

    public void setLlmEvaluation(String llmEvaluation)
    {
        this.llmEvaluation = llmEvaluation;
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

    public String getStatus()
    {
        return status;
    }

    public void setStatus(String status)
    {
        this.status = status;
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
                .append("reportId", getReportId())
                .append("taskId", getTaskId())
                .append("userId", getUserId())
                .append("bodyScore", getBodyScore())
                .append("techScore", getTechScore())
                .append("styleScore", getStyleScore())
                .append("finalScore", getFinalScore())
                .append("status", getStatus())
                .append("delFlag", getDelFlag())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .toString();
    }
}
