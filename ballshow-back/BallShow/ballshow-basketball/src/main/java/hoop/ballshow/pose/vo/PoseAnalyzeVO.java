package hoop.ballshow.pose.vo;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;

/**
 * 动作分析结果VO（返回给前端）
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class PoseAnalyzeVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 任务ID */
    private Long taskId;

    /** 动作类型(英文): shoot/dribble/pass/defend/layup/dunk */
    private String actionType;

    /** 动作类型(中文标签) */
    private String actionLabel;

    /** 动作评分 0-100 */
    private BigDecimal actionScore;

    /** 17关键点列表 */
    private List<KeypointItem> keypoints;

    /** 动作分解步骤 */
    private List<String> actionSteps;

    /** 处理耗时(ms) */
    private Integer costMs;

    public Long getTaskId() { return taskId; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }
    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }
    public String getActionLabel() { return actionLabel; }
    public void setActionLabel(String actionLabel) { this.actionLabel = actionLabel; }
    public BigDecimal getActionScore() { return actionScore; }
    public void setActionScore(BigDecimal actionScore) { this.actionScore = actionScore; }
    public List<KeypointItem> getKeypoints() { return keypoints; }
    public void setKeypoints(List<KeypointItem> keypoints) { this.keypoints = keypoints; }
    public List<String> getActionSteps() { return actionSteps; }
    public void setActionSteps(List<String> actionSteps) { this.actionSteps = actionSteps; }
    public Integer getCostMs() { return costMs; }
    public void setCostMs(Integer costMs) { this.costMs = costMs; }

    /**
     * 单个关键点
     */
    public static class KeypointItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private String name;
        private Double x;
        private Double y;
        private Double confidence;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public Double getX() { return x; }
        public void setX(Double x) { this.x = x; }
        public Double getY() { return y; }
        public void setY(Double y) { this.y = y; }
        public Double getConfidence() { return confidence; }
        public void setConfidence(Double confidence) { this.confidence = confidence; }
    }
}
