package hoop.ballshow.training.domain;

import java.math.BigDecimal;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 训练挑战对象 bball_training_challenge
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class BballTrainingChallenge extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 挑战ID */
    private Long challengeId;

    /** 发起者用户ID */
    private Long challengerId;

    /** 被挑战者ID(NULL=公开挑战) */
    private Long challengedId;

    /** 训练模式 */
    @Excel(name = "训练模式")
    private String mode;

    /** 难度等级 1-3 */
    @Excel(name = "难度等级")
    private Integer difficulty;

    /** 发起者得分 */
    @Excel(name = "发起者得分")
    private Integer challengerScore;

    /** 发起者准确率(%) */
    @Excel(name = "发起者准确率")
    private BigDecimal challengerAccuracy;

    /** 发起者最高连击 */
    private Integer challengerMaxCombo;

    /** 发起者关联训练记录ID */
    private Long challengerRecordId;

    /** 应战者得分 */
    @Excel(name = "应战者得分")
    private Integer challengedScore;

    /** 应战者准确率(%) */
    @Excel(name = "应战者准确率")
    private BigDecimal challengedAccuracy;

    /** 应战者最高连击 */
    private Integer challengedMaxCombo;

    /** 应战者关联训练记录ID */
    private Long challengedRecordId;

    /** 胜者用户ID(NULL=平局或未完成) */
    private Long winnerId;

    /** 状态: pending/accepted/completed/expired/cancelled */
    @Excel(name = "状态")
    private String status;

    /** 挑战过期时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date expiresAt;

    /** 对战完成时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date completedAt;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

    public Long getChallengeId()
    {
        return challengeId;
    }

    public void setChallengeId(Long challengeId)
    {
        this.challengeId = challengeId;
    }

    public Long getChallengerId()
    {
        return challengerId;
    }

    public void setChallengerId(Long challengerId)
    {
        this.challengerId = challengerId;
    }

    public Long getChallengedId()
    {
        return challengedId;
    }

    public void setChallengedId(Long challengedId)
    {
        this.challengedId = challengedId;
    }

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

    public Integer getChallengerScore()
    {
        return challengerScore;
    }

    public void setChallengerScore(Integer challengerScore)
    {
        this.challengerScore = challengerScore;
    }

    public BigDecimal getChallengerAccuracy()
    {
        return challengerAccuracy;
    }

    public void setChallengerAccuracy(BigDecimal challengerAccuracy)
    {
        this.challengerAccuracy = challengerAccuracy;
    }

    public Integer getChallengerMaxCombo()
    {
        return challengerMaxCombo;
    }

    public void setChallengerMaxCombo(Integer challengerMaxCombo)
    {
        this.challengerMaxCombo = challengerMaxCombo;
    }

    public Long getChallengerRecordId()
    {
        return challengerRecordId;
    }

    public void setChallengerRecordId(Long challengerRecordId)
    {
        this.challengerRecordId = challengerRecordId;
    }

    public Integer getChallengedScore()
    {
        return challengedScore;
    }

    public void setChallengedScore(Integer challengedScore)
    {
        this.challengedScore = challengedScore;
    }

    public BigDecimal getChallengedAccuracy()
    {
        return challengedAccuracy;
    }

    public void setChallengedAccuracy(BigDecimal challengedAccuracy)
    {
        this.challengedAccuracy = challengedAccuracy;
    }

    public Integer getChallengedMaxCombo()
    {
        return challengedMaxCombo;
    }

    public void setChallengedMaxCombo(Integer challengedMaxCombo)
    {
        this.challengedMaxCombo = challengedMaxCombo;
    }

    public Long getChallengedRecordId()
    {
        return challengedRecordId;
    }

    public void setChallengedRecordId(Long challengedRecordId)
    {
        this.challengedRecordId = challengedRecordId;
    }

    public Long getWinnerId()
    {
        return winnerId;
    }

    public void setWinnerId(Long winnerId)
    {
        this.winnerId = winnerId;
    }

    public String getStatus()
    {
        return status;
    }

    public void setStatus(String status)
    {
        this.status = status;
    }

    public Date getExpiresAt()
    {
        return expiresAt;
    }

    public void setExpiresAt(Date expiresAt)
    {
        this.expiresAt = expiresAt;
    }

    public Date getCompletedAt()
    {
        return completedAt;
    }

    public void setCompletedAt(Date completedAt)
    {
        this.completedAt = completedAt;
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
                .append("challengeId", getChallengeId())
                .append("challengerId", getChallengerId())
                .append("challengedId", getChallengedId())
                .append("mode", getMode())
                .append("difficulty", getDifficulty())
                .append("status", getStatus())
                .append("winnerId", getWinnerId())
                .append("expiresAt", getExpiresAt())
                .append("completedAt", getCompletedAt())
                .append("createTime", getCreateTime())
                .toString();
    }
}
