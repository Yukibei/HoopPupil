package hoop.ballshow.training.domain;

import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 训练计划模板对象 bball_training_plan_template
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class BballTrainingPlanTemplate extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 模板ID */
    private Long templateId;

    /** 计划名称 */
    @Excel(name = "计划名称")
    private String name;

    /** 计划描述 */
    @Excel(name = "计划描述")
    private String description;

    /** 封面emoji图标 */
    private String coverIcon;

    /** 整体难度 1-3 */
    @Excel(name = "难度等级")
    private Integer difficulty;

    /** 计划总天数 */
    @Excel(name = "总天数")
    private Integer durationDays;

    /** 分类: shooting/dribble/defense/mixed */
    @Excel(name = "分类")
    private String category;

    /** 是否系统预置 0否 1是 */
    private Integer isSystem;

    /** 自定义计划创建者ID */
    private Long creatorId;

    /** 阶段+每日训练任务JSON */
    private String stagesJson;

    /** 状态(0正常 1下架) */
    private String status;

    /** 删除标志(0存在 2删除) */
    private String delFlag;

    public Long getTemplateId()
    {
        return templateId;
    }

    public void setTemplateId(Long templateId)
    {
        this.templateId = templateId;
    }

    public String getName()
    {
        return name;
    }

    public void setName(String name)
    {
        this.name = name;
    }

    public String getDescription()
    {
        return description;
    }

    public void setDescription(String description)
    {
        this.description = description;
    }

    public String getCoverIcon()
    {
        return coverIcon;
    }

    public void setCoverIcon(String coverIcon)
    {
        this.coverIcon = coverIcon;
    }

    public Integer getDifficulty()
    {
        return difficulty;
    }

    public void setDifficulty(Integer difficulty)
    {
        this.difficulty = difficulty;
    }

    public Integer getDurationDays()
    {
        return durationDays;
    }

    public void setDurationDays(Integer durationDays)
    {
        this.durationDays = durationDays;
    }

    public String getCategory()
    {
        return category;
    }

    public void setCategory(String category)
    {
        this.category = category;
    }

    public Integer getIsSystem()
    {
        return isSystem;
    }

    public void setIsSystem(Integer isSystem)
    {
        this.isSystem = isSystem;
    }

    public Long getCreatorId()
    {
        return creatorId;
    }

    public void setCreatorId(Long creatorId)
    {
        this.creatorId = creatorId;
    }

    public String getStagesJson()
    {
        return stagesJson;
    }

    public void setStagesJson(String stagesJson)
    {
        this.stagesJson = stagesJson;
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
                .append("templateId", getTemplateId())
                .append("name", getName())
                .append("description", getDescription())
                .append("difficulty", getDifficulty())
                .append("durationDays", getDurationDays())
                .append("category", getCategory())
                .append("isSystem", getIsSystem())
                .append("status", getStatus())
                .append("delFlag", getDelFlag())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .toString();
    }
}
