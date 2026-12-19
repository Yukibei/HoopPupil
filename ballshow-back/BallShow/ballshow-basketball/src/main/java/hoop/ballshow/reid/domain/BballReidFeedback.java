package hoop.ballshow.reid.domain;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * ReID人工纠偏记录对象 bball_reid_feedback
 *
 * @author ballshow
 * @date 2026-03-09
 */
public class BballReidFeedback implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 纠偏ID */
    private Long feedbackId;

    /** 关联ReID任务ID */
    private Long taskId;

    /** 结果序号(第几个匹配项) */
    private Integer resultIndex;

    /** 被纠偏的图片标识 */
    private String imgId;

    /** 原始匹配分数 */
    private BigDecimal originalScore;

    /** 1正确 0错误 */
    private String isCorrect;

    /** 纠正后的正确球员ID */
    private Long correctPlayerId;

    /** 纠偏操作人ID */
    private Long feedbackUserId;

    /** 纠偏时间 */
    private Date createTime;

    public Long getFeedbackId() { return feedbackId; }
    public void setFeedbackId(Long feedbackId) { this.feedbackId = feedbackId; }

    public Long getTaskId() { return taskId; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }

    public Integer getResultIndex() { return resultIndex; }
    public void setResultIndex(Integer resultIndex) { this.resultIndex = resultIndex; }

    public String getImgId() { return imgId; }
    public void setImgId(String imgId) { this.imgId = imgId; }

    public BigDecimal getOriginalScore() { return originalScore; }
    public void setOriginalScore(BigDecimal originalScore) { this.originalScore = originalScore; }

    public String getIsCorrect() { return isCorrect; }
    public void setIsCorrect(String isCorrect) { this.isCorrect = isCorrect; }

    public Long getCorrectPlayerId() { return correctPlayerId; }
    public void setCorrectPlayerId(Long correctPlayerId) { this.correctPlayerId = correctPlayerId; }

    public Long getFeedbackUserId() { return feedbackUserId; }
    public void setFeedbackUserId(Long feedbackUserId) { this.feedbackUserId = feedbackUserId; }

    public Date getCreateTime() { return createTime; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
}
