package hoop.ballshow.training.vo;

import java.math.BigDecimal;

/**
 * 对战结果VO（胜负判定 + 差距分析）
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class ChallengeResultVO
{
    /** 挑战ID */
    private Long challengeId;

    /** 胜者ID（null=平局） */
    private Long winnerId;

    /** 败者ID（null=平局） */
    private Long loserId;

    /** 是否平局 */
    private Boolean isDraw;

    /** 判定依据: score / accuracy / max_combo / draw */
    private String decidedBy;

    // ---- 发起者 ----
    private Long challengerId;
    private String challengerName;
    private String challengerAvatar;
    private Integer challengerScore;
    private BigDecimal challengerAccuracy;
    private Integer challengerMaxCombo;

    // ---- 应战者 ----
    private Long challengedId;
    private String challengedName;
    private String challengedAvatar;
    private Integer challengedScore;
    private BigDecimal challengedAccuracy;
    private Integer challengedMaxCombo;

    // ---- 差距分析 ----
    /** 得分差 */
    private Integer scoreDiff;
    /** 准确率差 */
    private BigDecimal accuracyDiff;
    /** 连击差 */
    private Integer comboDiff;

    public Long getChallengeId()
    {
        return challengeId;
    }

    public void setChallengeId(Long challengeId)
    {
        this.challengeId = challengeId;
    }

    public Long getWinnerId()
    {
        return winnerId;
    }

    public void setWinnerId(Long winnerId)
    {
        this.winnerId = winnerId;
    }

    public Long getLoserId()
    {
        return loserId;
    }

    public void setLoserId(Long loserId)
    {
        this.loserId = loserId;
    }

    public Boolean getIsDraw()
    {
        return isDraw;
    }

    public void setIsDraw(Boolean isDraw)
    {
        this.isDraw = isDraw;
    }

    public String getDecidedBy()
    {
        return decidedBy;
    }

    public void setDecidedBy(String decidedBy)
    {
        this.decidedBy = decidedBy;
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

    public Integer getScoreDiff()
    {
        return scoreDiff;
    }

    public void setScoreDiff(Integer scoreDiff)
    {
        this.scoreDiff = scoreDiff;
    }

    public BigDecimal getAccuracyDiff()
    {
        return accuracyDiff;
    }

    public void setAccuracyDiff(BigDecimal accuracyDiff)
    {
        this.accuracyDiff = accuracyDiff;
    }

    public Integer getComboDiff()
    {
        return comboDiff;
    }

    public void setComboDiff(Integer comboDiff)
    {
        this.comboDiff = comboDiff;
    }
}
