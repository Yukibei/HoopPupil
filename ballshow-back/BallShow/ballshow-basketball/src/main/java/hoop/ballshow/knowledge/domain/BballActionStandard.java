package hoop.ballshow.knowledge.domain;

import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 动作标准知识库对象 bball_action_standard
 *
 * @author ballshow
 * @date 2026-03-15
 */
public class BballActionStandard extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 动作标准ID */
    private Long actionId;

    /** 动作类型: shoot/dribble/pass/defend/layup/dunk */
    @Excel(name = "动作类型")
    private String actionType;

    /** 动作名称 */
    @Excel(name = "动作名称")
    private String actionName;

    /** 动作阶段JSON（分阶段标准描述） */
    private String stagesJson;

    /** 标准关键点角度JSON */
    private String standardKeypointsJson;

    /** 评分权重JSON */
    private String scoringWeightsJson;

    /** 优化建议模板JSON */
    private String optimizationTemplates;

    /** 难度等级 1-5 */
    @Excel(name = "难度等级")
    private Integer difficulty;

    /** 显示排序 */
    private Integer sortOrder;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

    public Long getActionId()
    {
        return actionId;
    }

    public void setActionId(Long actionId)
    {
        this.actionId = actionId;
    }

    public String getActionType()
    {
        return actionType;
    }

    public void setActionType(String actionType)
    {
        this.actionType = actionType;
    }

    public String getActionName()
    {
        return actionName;
    }

    public void setActionName(String actionName)
    {
        this.actionName = actionName;
    }

    public String getStagesJson()
    {
        return stagesJson;
    }

    public void setStagesJson(String stagesJson)
    {
        this.stagesJson = stagesJson;
    }

    public String getStandardKeypointsJson()
    {
        return standardKeypointsJson;
    }

    public void setStandardKeypointsJson(String standardKeypointsJson)
    {
        this.standardKeypointsJson = standardKeypointsJson;
    }

    public String getScoringWeightsJson()
    {
        return scoringWeightsJson;
    }

    public void setScoringWeightsJson(String scoringWeightsJson)
    {
        this.scoringWeightsJson = scoringWeightsJson;
    }

    public String getOptimizationTemplates()
    {
        return optimizationTemplates;
    }

    public void setOptimizationTemplates(String optimizationTemplates)
    {
        this.optimizationTemplates = optimizationTemplates;
    }

    public Integer getDifficulty()
    {
        return difficulty;
    }

    public void setDifficulty(Integer difficulty)
    {
        this.difficulty = difficulty;
    }

    public Integer getSortOrder()
    {
        return sortOrder;
    }

    public void setSortOrder(Integer sortOrder)
    {
        this.sortOrder = sortOrder;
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
                .append("actionId", getActionId())
                .append("actionType", getActionType())
                .append("actionName", getActionName())
                .append("difficulty", getDifficulty())
                .append("sortOrder", getSortOrder())
                .append("delFlag", getDelFlag())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .append("updateBy", getUpdateBy())
                .append("updateTime", getUpdateTime())
                .toString();
    }
}
