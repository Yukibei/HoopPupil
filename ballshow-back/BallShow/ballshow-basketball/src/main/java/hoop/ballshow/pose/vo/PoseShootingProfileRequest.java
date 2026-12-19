package hoop.ballshow.pose.vo;

import com.alibaba.fastjson2.annotation.JSONField;
import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class PoseShootingProfileRequest implements Serializable
{
    private static final long serialVersionUID = 1L;

    private List<RecordItem> records;

    public List<RecordItem> getRecords() { return records; }
    public void setRecords(List<RecordItem> records) { this.records = records; }

    public static class RecordItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        @JsonProperty("template_name")
        @JsonAlias("templateName")
        @JSONField(name = "template_name")
        private String templateName;

        @JsonProperty("overall_similarity")
        @JsonAlias("overallSimilarity")
        @JSONField(name = "overall_similarity")
        private BigDecimal overallSimilarity;

        @JsonProperty("joint_similarities")
        @JsonAlias("jointSimilarities")
        @JSONField(name = "joint_similarities")
        private Map<String, BigDecimal> jointSimilarities;

        @JsonProperty("joint_deviations")
        @JsonAlias("jointDeviations")
        @JSONField(name = "joint_deviations")
        private Map<String, BigDecimal> jointDeviations;

        @JsonProperty("key_frames_user")
        @JsonAlias("keyFramesUser")
        @JSONField(name = "key_frames_user")
        private List<KeyFrameItem> keyFrames;

        private List<String> feedback;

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
    }

    public static class KeyFrameItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        @JsonProperty("frame_index")
        @JsonAlias("frameIndex")
        @JSONField(name = "frame_index")
        private Integer frameIndex;
        private BigDecimal timestamp;

        @JsonProperty("stage_name")
        @JsonAlias("stageName")
        @JSONField(name = "stage_name")
        private String stageName;

        @JsonProperty("joint_angles")
        @JsonAlias("jointAngles")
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
