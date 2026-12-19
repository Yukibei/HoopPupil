package hoop.ballshow.training.vo;

import java.util.Date;
import java.util.List;
import com.fasterxml.jackson.annotation.JsonFormat;

/**
 * 用户计划进度详情VO
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class PlanProgressVO
{
    /** 进度ID */
    private Long progressId;

    /** 模板ID */
    private Long templateId;

    /** 计划名称 */
    private String planName;

    /** 封面emoji图标 */
    private String coverIcon;

    /** 计划总天数 */
    private Integer durationDays;

    /** 分类 */
    private String category;

    /** 当前进行到第几天 */
    private Integer currentDay;

    /** 当前阶段索引 */
    private Integer currentStage;

    /** 进度百分比 0-100 */
    private Integer progressPercent;

    /** 已完成天数 */
    private Integer completedDayCount;

    /** 状态: active/completed/paused/abandoned */
    private String status;

    /** 加入计划时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date startedAt;

    /** 最近一次训练时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date lastActiveAt;

    /** 已完成天数详情JSON */
    private String completedDaysJson;

    /** 今日训练任务列表 */
    private List<DrillItem> todayDrills;

    /** 下一天训练任务预览 */
    private List<DrillItem> nextDayDrills;

    /** 今日训练天标题 */
    private String todayTitle;

    /** 阶段+每日训练任务JSON（完整计划结构） */
    private String stagesJson;

    /**
     * 训练项内部类
     */
    public static class DrillItem
    {
        /** 训练模式 */
        private String mode;

        /** 难度 */
        private Integer difficulty;

        /** 目标分数 */
        private Integer targetScore;

        /** 训练描述 */
        private String description;

        /** 是否已完成 */
        private Boolean completed;

        /** 关联训练记录ID */
        private Long recordId;

        public String getMode()
        {
            return mode;
        }

        public void setMode(String mode)
        {
            this.mode = mode;
        }

        public Integer getDifficulty()
        {
            return difficulty;
        }

        public void setDifficulty(Integer difficulty)
        {
            this.difficulty = difficulty;
        }

        public Integer getTargetScore()
        {
            return targetScore;
        }

        public void setTargetScore(Integer targetScore)
        {
            this.targetScore = targetScore;
        }

        public String getDescription()
        {
            return description;
        }

        public void setDescription(String description)
        {
            this.description = description;
        }

        public Boolean getCompleted()
        {
            return completed;
        }

        public void setCompleted(Boolean completed)
        {
            this.completed = completed;
        }

        public Long getRecordId()
        {
            return recordId;
        }

        public void setRecordId(Long recordId)
        {
            this.recordId = recordId;
        }
    }

    public Long getProgressId()
    {
        return progressId;
    }

    public void setProgressId(Long progressId)
    {
        this.progressId = progressId;
    }

    public Long getTemplateId()
    {
        return templateId;
    }

    public void setTemplateId(Long templateId)
    {
        this.templateId = templateId;
    }

    public String getPlanName()
    {
        return planName;
    }

    public void setPlanName(String planName)
    {
        this.planName = planName;
    }

    public String getCoverIcon()
    {
        return coverIcon;
    }

    public void setCoverIcon(String coverIcon)
    {
        this.coverIcon = coverIcon;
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

    public Integer getCurrentDay()
    {
        return currentDay;
    }

    public void setCurrentDay(Integer currentDay)
    {
        this.currentDay = currentDay;
    }

    public Integer getCurrentStage()
    {
        return currentStage;
    }

    public void setCurrentStage(Integer currentStage)
    {
        this.currentStage = currentStage;
    }

    public Integer getProgressPercent()
    {
        return progressPercent;
    }

    public void setProgressPercent(Integer progressPercent)
    {
        this.progressPercent = progressPercent;
    }

    public Integer getCompletedDayCount()
    {
        return completedDayCount;
    }

    public void setCompletedDayCount(Integer completedDayCount)
    {
        this.completedDayCount = completedDayCount;
    }

    public String getStatus()
    {
        return status;
    }

    public void setStatus(String status)
    {
        this.status = status;
    }

    public Date getStartedAt()
    {
        return startedAt;
    }

    public void setStartedAt(Date startedAt)
    {
        this.startedAt = startedAt;
    }

    public Date getLastActiveAt()
    {
        return lastActiveAt;
    }

    public void setLastActiveAt(Date lastActiveAt)
    {
        this.lastActiveAt = lastActiveAt;
    }

    public String getCompletedDaysJson()
    {
        return completedDaysJson;
    }

    public void setCompletedDaysJson(String completedDaysJson)
    {
        this.completedDaysJson = completedDaysJson;
    }

    public List<DrillItem> getTodayDrills()
    {
        return todayDrills;
    }

    public void setTodayDrills(List<DrillItem> todayDrills)
    {
        this.todayDrills = todayDrills;
    }

    public List<DrillItem> getNextDayDrills()
    {
        return nextDayDrills;
    }

    public void setNextDayDrills(List<DrillItem> nextDayDrills)
    {
        this.nextDayDrills = nextDayDrills;
    }

    public String getTodayTitle()
    {
        return todayTitle;
    }

    public void setTodayTitle(String todayTitle)
    {
        this.todayTitle = todayTitle;
    }

    public String getStagesJson()
    {
        return stagesJson;
    }

    public void setStagesJson(String stagesJson)
    {
        this.stagesJson = stagesJson;
    }
}
