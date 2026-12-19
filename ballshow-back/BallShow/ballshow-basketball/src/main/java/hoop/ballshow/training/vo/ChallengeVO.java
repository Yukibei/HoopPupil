package hoop.ballshow.training.vo;

import java.math.BigDecimal;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;

/**
 * 挑战详情VO（含双方用户信息和成绩对比）
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class ChallengeVO
{
    /** 挑战ID */
    private Long challengeId;

    /** 训练模式 */
    private String mode;

    /** 难度等级 */
    private Integer difficulty;

    /** 状态 */
    private String status;

    /** 胜者ID */
    private Long winnerId;

    /** 过期时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date expiresAt;

    /** 完成时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date completedAt;

    /** 创建时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;

    // ---- 发起者信息 ----
    private Long challengerId;
    private String challengerName;
    private String challengerAvatar;
    private Integer challengerScore;
    private BigDecimal challengerAccuracy;
    private Integer challengerMaxCombo;

    // ---- 应战者信息 ----
    private Long challengedId;
    private String challengedName;
    private String challengedAvatar;
    private Integer challengedScore;
    private BigDecimal challengedAccuracy;
    private Integer challengedMaxCombo;

    public Long getChallengeId()
    {
        return challengeId;
    }

    public void setChallengeId(Long challengeId)
    {
        this.challengeId = challengeId;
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

    public String getStatus()
    {
        return status;
    }

    public void setStatus(String status)
    {
        this.status = status;
    }

    public Long getWinnerId()
    {
        return winnerId;
    }

    public void setWinnerId(Long winnerId)
    {
        this.winnerId = winnerId;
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

    public Date getCreateTime()
    {
        return createTime;
    }

    public void setCreateTime(Date createTime)
    {
        this.createTime = createTime;
    }

    public Long getChallengerId()
    {
        return challengerId;
    }

    public void setChallengerId(Long challengerId)
    {
        this.challengerId = challengerId;
    }

    public String getChallengerName()
    {
        return challengerName;
    }

    public void setChallengerName(String challengerName)
    {
        this.challengerName = challengerName;
    }

    public String getChallengerAvatar()
    {
        return challengerAvatar;
    }

    public void setChallengerAvatar(String challengerAvatar)
    {
        this.challengerAvatar = challengerAvatar;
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

    public Long getChallengedId()
    {
        return challengedId;
    }

    public void setChallengedId(Long challengedId)
    {
        this.challengedId = challengedId;
    }

    public String getChallengedName()
    {
        return challengedName;
    }

    public void setChallengedName(String challengedName)
    {
        this.challengedName = challengedName;
    }

    public String getChallengedAvatar()
    {
        return challengedAvatar;
    }

    public void setChallengedAvatar(String challengedAvatar)
    {
        this.challengedAvatar = challengedAvatar;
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
}
