package hoop.ballshow.knowledge.domain;

import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.math.BigDecimal;

/**
 * 安全规则对象 bball_safety_rule
 *
 * @author ballshow
 * @date 2026-03-15
 */
public class BballSafetyRule extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 规则ID */
    private Long ruleId;

    /** 关节名称 */
    @Excel(name = "关节名称")
    private String jointName;

    /** 关联动作类型 */
    @Excel(name = "动作类型")
    private String actionType;

    /** 安全角度下限 */
    @Excel(name = "安全角度下限")
    private BigDecimal safeAngleMin;

    /** 安全角度上限 */
    @Excel(name = "安全角度上限")
    private BigDecimal safeAngleMax;

    /** 危险角度下限 */
    @Excel(name = "危险角度下限")
    private BigDecimal dangerAngleMin;

    /** 危险角度上限 */
    @Excel(name = "危险角度上限")
    private BigDecimal dangerAngleMax;

    /** 风险等级: low/medium/high */
    @Excel(name = "风险等级")
    private String riskLevel;

    /** 可能的损伤类型 */
    @Excel(name = "损伤类型")
    private String injuryType;

    /** 安全建议 */
    @Excel(name = "安全建议")
    private String suggestion;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

    public Long getRuleId()
    {
        return ruleId;
    }

    public void setRuleId(Long ruleId)
    {
        this.ruleId = ruleId;
    }

    public String getJointName()
    {
        return jointName;
    }

    public void setJointName(String jointName)
    {
        this.jointName = jointName;
    }

    public String getActionType()
    {
        return actionType;
    }

    public void setActionType(String actionType)
    {
        this.actionType = actionType;
    }

    public BigDecimal getSafeAngleMin()
    {
        return safeAngleMin;
    }

    public void setSafeAngleMin(BigDecimal safeAngleMin)
    {
        this.safeAngleMin = safeAngleMin;
    }

    public BigDecimal getSafeAngleMax()
    {
        return safeAngleMax;
    }

    public void setSafeAngleMax(BigDecimal safeAngleMax)
    {
        this.safeAngleMax = safeAngleMax;
    }

    public BigDecimal getDangerAngleMin()
    {
        return dangerAngleMin;
    }

    public void setDangerAngleMin(BigDecimal dangerAngleMin)
    {
        this.dangerAngleMin = dangerAngleMin;
    }

    public BigDecimal getDangerAngleMax()
    {
        return dangerAngleMax;
    }

    public void setDangerAngleMax(BigDecimal dangerAngleMax)
    {
        this.dangerAngleMax = dangerAngleMax;
    }

    public String getRiskLevel()
    {
        return riskLevel;
    }

    public void setRiskLevel(String riskLevel)
    {
        this.riskLevel = riskLevel;
    }

    public String getInjuryType()
    {
        return injuryType;
    }

    public void setInjuryType(String injuryType)
    {
        this.injuryType = injuryType;
    }

    public String getSuggestion()
    {
        return suggestion;
    }

    public void setSuggestion(String suggestion)
    {
        this.suggestion = suggestion;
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
                .append("ruleId", getRuleId())
                .append("jointName", getJointName())
                .append("actionType", getActionType())
                .append("riskLevel", getRiskLevel())
                .append("injuryType", getInjuryType())
                .append("delFlag", getDelFlag())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .append("updateBy", getUpdateBy())
                .append("updateTime", getUpdateTime())
                .toString();
    }
}
