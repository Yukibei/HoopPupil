package hoop.ballshow.training.domain;

import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 用户训练计划进度对象 bball_training_plan_progress
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class BballTrainingPlanProgress extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 进度ID */
    private Long progressId;

    /** 用户ID */
    private Long userId;

    /** 关联计划模板ID */
    private Long templateId;

    /** 当前进行到第几天 */
    @Excel(name = "当前天数")
    private Integer currentDay;

    /** 当前阶段索引 */
    private Integer currentStage;

    /** 加入计划时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Excel(name = "加入时间", dateFormat = "yyyy-MM-dd")
    private Date startedAt;

    /** 最近一次训练时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date lastActiveAt;

    /** 已完成天数详情JSON */
    private String completedDaysJson;

    /** 状态: active/completed/paused/abandoned */
    @Excel(name = "状态")
    private String status;

    /** 删除标志(0存在 2删除) */
    private String delFlag;

    public Long getProgressId()
    {
        return progressId;
    }

    public void setProgressId(Long progressId)
    {
        this.progressId = progressId;
    }

    public Long getUserId()
    {
        return userId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
    }

    public Long getTemplateId()
    {
        return templateId;
    }

    public void setTemplateId(Long templateId)
    {
        this.templateId = templateId;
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
                .append("progressId", getProgressId())
                .append("userId", getUserId())
                .append("templateId", getTemplateId())
                .append("currentDay", getCurrentDay())
                .append("currentStage", getCurrentStage())
                .append("startedAt", getStartedAt())
                .append("lastActiveAt", getLastActiveAt())
                .append("status", getStatus())
                .append("delFlag", getDelFlag())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .toString();
    }
}
