package hoop.ballshow.reid.domain;

import java.math.BigDecimal;
import java.util.Date;

/**
 * ReID人工纠偏记录展示 VO，含图片URL用于前端展示
 *
 * @author ballshow
 * @date 2026-03-12
 */
public class ReidFeedbackVO
{
    private Long feedbackId;
    private Long taskId;
    private Integer resultIndex;
    private String imgId;
    /** 图库图片URL（由 img_label=imgId 查 bball_gallery 填充） */
    private String imgUrl;
    private BigDecimal originalScore;
    private String isCorrect;
    private Long correctPlayerId;
    private Long feedbackUserId;
    private Date createTime;

    public Long getFeedbackId() { return feedbackId; }
    public void setFeedbackId(Long feedbackId) { this.feedbackId = feedbackId; }

    public Long getTaskId() { return taskId; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }

    public Integer getResultIndex() { return resultIndex; }
    public void setResultIndex(Integer resultIndex) { this.resultIndex = resultIndex; }

    public String getImgId() { return imgId; }
    public void setImgId(String imgId) { this.imgId = imgId; }

    public String getImgUrl() { return imgUrl; }
    public void setImgUrl(String imgUrl) { this.imgUrl = imgUrl; }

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
