package hoop.ballshow.pose.vo.stgcn;

import hoop.ballshow.pose.vo.PoseAnalyzeVO;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;

public class PoseStgcnAnalyzeVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String actionType;
    private String actionLabel;
    private BigDecimal confidence;
    private String ntuClassName;
    private BigDecimal ntuConfidence;
    private String method;
    private String skeletonImageBase64;
    private Integer totalFrames;
    private BigDecimal videoDuration;
    private Integer costMs;
    private List<TopPredictionItem> top5Ntu;
    private List<PlaybackFrameItem> playbackFrames;
    private List<ActionCandidateItem> actionCandidates;
    private JointEvidenceItem jointEvidence;

    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }
    public String getActionLabel() { return actionLabel; }
    public void setActionLabel(String actionLabel) { this.actionLabel = actionLabel; }
    public BigDecimal getConfidence() { return confidence; }
    public void setConfidence(BigDecimal confidence) { this.confidence = confidence; }
    public String getNtuClassName() { return ntuClassName; }
    public void setNtuClassName(String ntuClassName) { this.ntuClassName = ntuClassName; }
    public BigDecimal getNtuConfidence() { return ntuConfidence; }
    public void setNtuConfidence(BigDecimal ntuConfidence) { this.ntuConfidence = ntuConfidence; }
    public String getMethod() { return method; }
    public void setMethod(String method) { this.method = method; }
    public String getSkeletonImageBase64() { return skeletonImageBase64; }
    public void setSkeletonImageBase64(String skeletonImageBase64) { this.skeletonImageBase64 = skeletonImageBase64; }
    public Integer getTotalFrames() { return totalFrames; }
    public void setTotalFrames(Integer totalFrames) { this.totalFrames = totalFrames; }
    public BigDecimal getVideoDuration() { return videoDuration; }
    public void setVideoDuration(BigDecimal videoDuration) { this.videoDuration = videoDuration; }
    public Integer getCostMs() { return costMs; }
    public void setCostMs(Integer costMs) { this.costMs = costMs; }
    public List<TopPredictionItem> getTop5Ntu() { return top5Ntu; }
    public void setTop5Ntu(List<TopPredictionItem> top5Ntu) { this.top5Ntu = top5Ntu; }
    public List<PlaybackFrameItem> getPlaybackFrames() { return playbackFrames; }
    public void setPlaybackFrames(List<PlaybackFrameItem> playbackFrames) { this.playbackFrames = playbackFrames; }
    public List<ActionCandidateItem> getActionCandidates() { return actionCandidates; }
    public void setActionCandidates(List<ActionCandidateItem> actionCandidates) { this.actionCandidates = actionCandidates; }
    public JointEvidenceItem getJointEvidence() { return jointEvidence; }
    public void setJointEvidence(JointEvidenceItem jointEvidence) { this.jointEvidence = jointEvidence; }

    public static class TopPredictionItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private String label;
        private BigDecimal confidence;

        public String getLabel() { return label; }
        public void setLabel(String label) { this.label = label; }
        public BigDecimal getConfidence() { return confidence; }
        public void setConfidence(BigDecimal confidence) { this.confidence = confidence; }
    }

    public static class PlaybackFrameItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private Integer frameIndex;
        private BigDecimal timestampSec;
        private List<PoseAnalyzeVO.KeypointItem> keypoints;

        public Integer getFrameIndex() { return frameIndex; }
        public void setFrameIndex(Integer frameIndex) { this.frameIndex = frameIndex; }
        public BigDecimal getTimestampSec() { return timestampSec; }
        public void setTimestampSec(BigDecimal timestampSec) { this.timestampSec = timestampSec; }
        public List<PoseAnalyzeVO.KeypointItem> getKeypoints() { return keypoints; }
        public void setKeypoints(List<PoseAnalyzeVO.KeypointItem> keypoints) { this.keypoints = keypoints; }
    }

    public static class ActionCandidateItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private String actionType;
        private String actionLabel;
        private BigDecimal score;
        private String source;
        private List<String> reasons;

        public String getActionType() { return actionType; }
        public void setActionType(String actionType) { this.actionType = actionType; }
        public String getActionLabel() { return actionLabel; }
        public void setActionLabel(String actionLabel) { this.actionLabel = actionLabel; }
        public BigDecimal getScore() { return score; }
        public void setScore(BigDecimal score) { this.score = score; }
        public String getSource() { return source; }
        public void setSource(String source) { this.source = source; }
        public List<String> getReasons() { return reasons; }
        public void setReasons(List<String> reasons) { this.reasons = reasons; }
    }

    public static class JointEvidenceItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private Boolean detectorEnabled;
        private String poseAction;
        private BigDecimal poseScore;
        private String finalAction;
        private String finalLabel;
        private String summary;
        private List<String> keyNotes;

        public Boolean getDetectorEnabled() { return detectorEnabled; }
        public void setDetectorEnabled(Boolean detectorEnabled) { this.detectorEnabled = detectorEnabled; }
        public String getPoseAction() { return poseAction; }
        public void setPoseAction(String poseAction) { this.poseAction = poseAction; }
        public BigDecimal getPoseScore() { return poseScore; }
        public void setPoseScore(BigDecimal poseScore) { this.poseScore = poseScore; }
        public String getFinalAction() { return finalAction; }
        public void setFinalAction(String finalAction) { this.finalAction = finalAction; }
        public String getFinalLabel() { return finalLabel; }
        public void setFinalLabel(String finalLabel) { this.finalLabel = finalLabel; }
        public String getSummary() { return summary; }
        public void setSummary(String summary) { this.summary = summary; }
        public List<String> getKeyNotes() { return keyNotes; }
        public void setKeyNotes(List<String> keyNotes) { this.keyNotes = keyNotes; }
    }
}
