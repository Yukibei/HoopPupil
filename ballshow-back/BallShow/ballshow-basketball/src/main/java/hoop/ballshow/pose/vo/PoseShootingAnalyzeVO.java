package hoop.ballshow.pose.vo;

import com.alibaba.fastjson2.annotation.JSONField;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class PoseShootingAnalyzeVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    @JSONField(name = "template_name")
    private String templateName;

    @JSONField(name = "overall_similarity")
    private BigDecimal overallSimilarity;

    @JSONField(name = "joint_similarities")
    private Map<String, BigDecimal> jointSimilarities;

    @JSONField(name = "joint_deviations")
    private Map<String, BigDecimal> jointDeviations;

    @JSONField(name = "key_frames")
    private List<KeyFrameItem> keyFrames;

    private List<String> feedback;

    @JSONField(name = "cost_ms")
    private Integer costMs;

    public String getTemplateName() { return templateName; }
    public void setTemplateName(String templateName) { this.templateName = templateName; }
    public BigDecimal getOverallSimilarity() { return overallSimilarity; }
    public void setOverallSimilarity(BigDecimal overallSimilarity) { this.overallSimilarity = overallSimilarity; }
    public Map<String, BigDecimal> getJointSimilarities() { return jointSimilarities; }
    public void setJointSimilarities(Map<String, BigDecimal> jointSimilarities) { this.jointSimilarities = jointSimilarities; }
    public Map<String, BigDecimal> getJointDeviations() { return jointDeviations; }
    public void setJointDeviations(Map<String, BigDecimal> jointDeviations) { this.jointDeviations = jointDeviations; }
    public List<KeyFrameItem> getKeyFrames() { return keyFrames; }
    public void setKeyFrames(List<KeyFrameItem> keyFrames) { this.keyFrames = keyFrames; }
    public List<String> getFeedback() { return feedback; }
    public void setFeedback(List<String> feedback) { this.feedback = feedback; }
    public Integer getCostMs() { return costMs; }
    public void setCostMs(Integer costMs) { this.costMs = costMs; }

    public static class KeyFrameItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        @JSONField(name = "frame_index")
        private Integer frameIndex;
        private BigDecimal timestamp;

        @JSONField(name = "stage_name")
        private String stageName;

        @JSONField(name = "joint_angles")
        private Map<String, BigDecimal> jointAngles;

        public Integer getFrameIndex() { return frameIndex; }
        public void setFrameIndex(Integer frameIndex) { this.frameIndex = frameIndex; }
        public BigDecimal getTimestamp() { return timestamp; }
        public void setTimestamp(BigDecimal timestamp) { this.timestamp = timestamp; }
        public String getStageName() { return stageName; }
        public void setStageName(String stageName) { this.stageName = stageName; }
        public Map<String, BigDecimal> getJointAngles() { return jointAngles; }
        public void setJointAngles(Map<String, BigDecimal> jointAngles) { this.jointAngles = jointAngles; }
    }
}