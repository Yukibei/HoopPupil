package hoop.ballshow.training.domain;

import java.io.Serializable;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 每日训练目标对象 bball_daily_training_goal
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class BballDailyTrainingGoal implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 主键ID */
    private Long id;

    /** 用户ID */
    private Long userId;

    /** 目标日期 */
    @JsonFormat(pattern = "yyyy-MM-dd")
    private Date goalDate;

    /** 目标类型: any_session/mode_score/shot_pct */
    private String goalType;

    /** 目标值(JSON) */
    private String goalTarget;

    /** 是否完成 0否 1是 */
    private Integer completed;

    /** 完成时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date completedAt;

    /** 完成关联记录ID */
    private Long completedRecordId;

    /** 创建时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;

    public Long getId()
    {
        return id;
    }

    public void setId(Long id)
    {
        this.id = id;
    }

    public Long getUserId()
    {
        return userId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
    }

    public Date getGoalDate()
    {
        return goalDate;
    }

    public void setGoalDate(Date goalDate)
    {
        this.goalDate = goalDate;
    }

    public String getGoalType()
    {
        return goalType;
    }

    public void setGoalType(String goalType)
    {
        this.goalType = goalType;
    }

    public String getGoalTarget()
    {
        return goalTarget;
    }

    public void setGoalTarget(String goalTarget)
    {
        this.goalTarget = goalTarget;
    }

    public Integer getCompleted()
    {
        return completed;
    }

    public void setCompleted(Integer completed)
    {
        this.completed = completed;
    }

    public Date getCompletedAt()
    {
        return completedAt;
    }

    public void setCompletedAt(Date completedAt)
    {
        this.completedAt = completedAt;
    }

    public Long getCompletedRecordId()
    {
        return completedRecordId;
    }

    public void setCompletedRecordId(Long completedRecordId)
    {
        this.completedRecordId = completedRecordId;
    }

    public Date getCreateTime()
    {
        return createTime;
    }

    public void setCreateTime(Date createTime)
    {
        this.createTime = createTime;
    }

    @Override
    public String toString()
    {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("id", getId())
                .append("userId", getUserId())
                .append("goalDate", getGoalDate())
                .append("goalType", getGoalType())
                .append("completed", getCompleted())
                .append("completedAt", getCompletedAt())
                .append("createTime", getCreateTime())
                .toString();
    }
}
