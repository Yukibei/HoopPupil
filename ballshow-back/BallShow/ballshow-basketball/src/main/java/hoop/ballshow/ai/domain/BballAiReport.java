package hoop.ballshow.ai.domain;

import java.math.BigDecimal;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * AI球探报告对象 bball_ai_report
 *
 * @author yuki
 * @date 2026-03-03
 */
public class BballAiReport extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 报告ID */
    private Long reportId;

    /** 用户ID */
    private Long userId;

    /** 球员ID */
    @Excel(name = "球员ID")
    private Long playerId;

    /** 赛季 */
    @Excel(name = "赛季")
    private String season;

    /** 报告类型(0综合 1进攻 2防守) */
    @Excel(name = "报告类型", readConverterExp = "0=综合,1=进攻,2=防守")
    private String reportType;

    /** 报告正文 */
    private String content;
    private String evidenceJson;

    public String getEvidenceJson() { return evidenceJson; }
    public void setEvidenceJson(String evidenceJson) { this.evidenceJson = evidenceJson; }

    /** 优势标签(JSON数组) */
    private String strengths;

    /** 弱点标签(JSON数组) */
    private String weaknesses;

    /** 综合评分(0-10) */
    @Excel(name = "综合评分")
    private BigDecimal overallRating;

    /** AI模型标识 */
    private String aiModel;

    /** AI接口耗时(ms) */
    private Integer aiCostMs;

    /** 状态(0生成中 1完成 2失败) */
    @Excel(name = "状态", readConverterExp = "0=生成中,1=完成,2=失败")
    private String status;

    /** 错误信息 */
    private String errorMsg;

    /** 删除标志 */
    private String delFlag;

    public void setReportId(Long reportId)
    {
        this.reportId = reportId;
    }

    public Long getReportId()
    {
        return reportId;
    }

    public void setPlayerId(Long playerId)
    {
        this.playerId = playerId;
    }

    public Long getUserId()
    {
        return userId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
    }

    public Long getPlayerId()
    {
        return playerId;
    }

    public void setSeason(String season)
    {
        this.season = season;
    }

    public String getSeason()
    {
        return season;
    }

    public void setReportType(String reportType)
    {
        this.reportType = reportType;
    }

    public String getReportType()
    {
        return reportType;
    }

    public void setContent(String content)
    {
        this.content = content;
    }

    public String getContent()
    {
        return content;
    }

    public void setStrengths(String strengths)
    {
        this.strengths = strengths;
    }

    public String getStrengths()
    {
        return strengths;
    }

    public void setWeaknesses(String weaknesses)
    {
        this.weaknesses = weaknesses;
    }

    public String getWeaknesses()
    {
        return weaknesses;
    }

    public void setOverallRating(BigDecimal overallRating)
    {
        this.overallRating = overallRating;
    }

    public BigDecimal getOverallRating()
    {
        return overallRating;
    }

    public void setAiModel(String aiModel)
    {
        this.aiModel = aiModel;
    }

    public String getAiModel()
    {
        return aiModel;
    }

    public void setAiCostMs(Integer aiCostMs)
    {
        this.aiCostMs = aiCostMs;
    }

    public Integer getAiCostMs()
    {
        return aiCostMs;
    }

    public void setStatus(String status)
    {
        this.status = status;
    }

    public String getStatus()
    {
        return status;
    }

    public void setErrorMsg(String errorMsg)
    {
        this.errorMsg = errorMsg;
    }

    public String getErrorMsg()
    {
        return errorMsg;
    }

    public void setDelFlag(String delFlag)
    {
        this.delFlag = delFlag;
    }

    public String getDelFlag()
    {
        return delFlag;
    }

    @Override
    public String toString() {
        return new ToStringBuilder(this,ToStringStyle.MULTI_LINE_STYLE)
                .append("reportId", getReportId())
                .append("userId", getUserId())
                .append("playerId", getPlayerId())
                .append("season", getSeason())
                .append("reportType", getReportType())
                .append("content", getContent())
                .append("strengths", getStrengths())
                .append("weaknesses", getWeaknesses())
                .append("overallRating", getOverallRating())
                .append("aiModel", getAiModel())
                .append("aiCostMs", getAiCostMs())
                .append("status", getStatus())
                .append("errorMsg", getErrorMsg())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .append("updateBy", getUpdateBy())
                .append("updateTime", getUpdateTime())
                .append("delFlag", getDelFlag())
                .toString();
    }
}
