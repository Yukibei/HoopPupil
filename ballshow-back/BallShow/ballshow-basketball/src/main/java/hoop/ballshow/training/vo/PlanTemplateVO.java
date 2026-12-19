package hoop.ballshow.training.vo;

/**
 * 计划模板展示VO（含当前用户进度信息）
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class PlanTemplateVO
{
    /** 模板ID */
    private Long templateId;

    /** 计划名称 */
    private String name;

    /** 计划描述 */
    private String description;

    /** 封面emoji图标 */
    private String coverIcon;

    /** 整体难度 1-3 */
    private Integer difficulty;

    /** 计划总天数 */
    private Integer durationDays;

    /** 分类 */
    private String category;

    /** 是否系统预置 */
    private Integer isSystem;

    /** 阶段+每日训练任务JSON */
    private String stagesJson;

    /** 当前用户是否已加入 */
    private Boolean joined;

    /** 用户进度百分比 0-100 */
    private Integer progressPercent;

    /** 用户当前进行到第几天 */
    private Integer currentDay;

    /** 用户计划状态: active/completed/paused/abandoned/null(未加入) */
    private String progressStatus;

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

    public String getStagesJson()
    {
        return stagesJson;
    }

    public void setStagesJson(String stagesJson)
    {
        this.stagesJson = stagesJson;
    }

    public Boolean getJoined()
    {
        return joined;
    }

    public void setJoined(Boolean joined)
    {
        this.joined = joined;
    }

    public Integer getProgressPercent()
    {
        return progressPercent;
    }

    public void setProgressPercent(Integer progressPercent)
    {
        this.progressPercent = progressPercent;
    }

    public Integer getCurrentDay()
    {
        return currentDay;
    }

    public void setCurrentDay(Integer currentDay)
    {
        this.currentDay = currentDay;
    }

    public String getProgressStatus()
    {
        return progressStatus;
    }

    public void setProgressStatus(String progressStatus)
    {
        this.progressStatus = progressStatus;
    }
}
