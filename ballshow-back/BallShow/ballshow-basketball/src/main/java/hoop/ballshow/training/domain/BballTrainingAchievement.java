package hoop.ballshow.training.domain;

import java.io.Serializable;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 训练成就对象 bball_training_achievement
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class BballTrainingAchievement implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 主键ID */
    private Long id;

    /** 用户ID */
    private Long userId;

    /** 成就标识 */
    private String achievementKey;

    /** 解锁时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date unlockedAt;

    /** 触发记录ID */
    private Long triggerRecordId;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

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

    public String getAchievementKey()
    {
        return achievementKey;
    }

    public void setAchievementKey(String achievementKey)
    {
        this.achievementKey = achievementKey;
    }

    public Date getUnlockedAt()
    {
        return unlockedAt;
    }

    public void setUnlockedAt(Date unlockedAt)
    {
        this.unlockedAt = unlockedAt;
    }

    public Long getTriggerRecordId()
    {
        return triggerRecordId;
    }

    public void setTriggerRecordId(Long triggerRecordId)
    {
        this.triggerRecordId = triggerRecordId;
    }

    public String getDelFlag()
    {
        return delFlag;
    }

    public void setDelFlag(String delFlag)
    {
        this.delFlag = delFlag;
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
                .append("achievementKey", getAchievementKey())
                .append("unlockedAt", getUnlockedAt())
                .append("triggerRecordId", getTriggerRecordId())
                .append("delFlag", getDelFlag())
                .append("createTime", getCreateTime())
                .toString();
    }
}
