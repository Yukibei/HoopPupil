package hoop.ballshow.pose.vo;

import com.alibaba.fastjson2.JSONObject;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;

public class VideoAnalyzeVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long taskId;
    private List<KeyFrameItem> keyFrames;
    private String actionType;
    private String actionLabel;
    private List<String> actionSteps;
    private BigDecimal techScore;
    private BigDecimal safetyScore;
    private BigDecimal finalScore;
    private List<EnhancedAnalyzeVO.StageItem> stageAnalyses;
    private List<EnhancedAnalyzeVO.DiagnosisItem> safetyDiagnoses;
    private JSONObject postureMetrics;
    private JSONObject shootingCorrection;
    private String llmAdvice;
    private String llmModel;
    private Integer videoDuration;
    private Integer totalFrames;
    private Integer costMs;
    private List<ActionCandidateItem> actionCandidates;
    private JointEvidenceItem jointEvidence;
    private SpeedHeatmapItem speedHeatmap;
    private JSONObject advancedFeatures;
    private String sourceFileName;

    public Long getTaskId() { return taskId; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }
    public List<KeyFrameItem> getKeyFrames() { return keyFrames; }
    public void setKeyFrames(List<KeyFrameItem> keyFrames) { this.keyFrames = keyFrames; }
    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }
    public String getActionLabel() { return actionLabel; }
    public void setActionLabel(String actionLabel) { this.actionLabel = actionLabel; }
    public List<String> getActionSteps() { return actionSteps; }
    public void setActionSteps(List<String> actionSteps) { this.actionSteps = actionSteps; }
    public BigDecimal getTechScore() { return techScore; }
    public void setTechScore(BigDecimal techScore) { this.techScore = techScore; }
    public BigDecimal getSafetyScore() { return safetyScore; }
    public void setSafetyScore(BigDecimal safetyScore) { this.safetyScore = safetyScore; }
    public BigDecimal getFinalScore() { return finalScore; }
    public void setFinalScore(BigDecimal finalScore) { this.finalScore = finalScore; }
    public List<EnhancedAnalyzeVO.StageItem> getStageAnalyses() { return stageAnalyses; }
    public void setStageAnalyses(List<EnhancedAnalyzeVO.StageItem> stageAnalyses) { this.stageAnalyses = stageAnalyses; }
    public List<EnhancedAnalyzeVO.DiagnosisItem> getSafetyDiagnoses() { return safetyDiagnoses; }
    public void setSafetyDiagnoses(List<EnhancedAnalyzeVO.DiagnosisItem> safetyDiagnoses) { this.safetyDiagnoses = safetyDiagnoses; }
    public JSONObject getPostureMetrics() { return postureMetrics; }
    public void setPostureMetrics(JSONObject postureMetrics) { this.postureMetrics = postureMetrics; }
    public JSONObject getShootingCorrection() { return shootingCorrection; }
    public void setShootingCorrection(JSONObject shootingCorrection) { this.shootingCorrection = shootingCorrection; }
    public String getLlmAdvice() { return llmAdvice; }
    public void setLlmAdvice(String llmAdvice) { this.llmAdvice = llmAdvice; }
    public String getLlmModel() { return llmModel; }
    public void setLlmModel(String llmModel) { this.llmModel = llmModel; }
    public Integer getVideoDuration() { return videoDuration; }
    public void setVideoDuration(Integer videoDuration) { this.videoDuration = videoDuration; }
    public Integer getTotalFrames() { return totalFrames; }
    public void setTotalFrames(Integer totalFrames) { this.totalFrames = totalFrames; }
    public Integer getCostMs() { return costMs; }
    public void setCostMs(Integer costMs) { this.costMs = costMs; }
    public List<ActionCandidateItem> getActionCandidates() { return actionCandidates; }
    public void setActionCandidates(List<ActionCandidateItem> actionCandidates) { this.actionCandidates = actionCandidates; }
    public JointEvidenceItem getJointEvidence() { return jointEvidence; }
    public void setJointEvidence(JointEvidenceItem jointEvidence) { this.jointEvidence = jointEvidence; }
    public SpeedHeatmapItem getSpeedHeatmap() { return speedHeatmap; }
    public void setSpeedHeatmap(SpeedHeatmapItem speedHeatmap) { this.speedHeatmap = speedHeatmap; }
    public JSONObject getAdvancedFeatures() { return advancedFeatures; }
    public void setAdvancedFeatures(JSONObject advancedFeatures) { this.advancedFeatures = advancedFeatures; }
    public String getSourceFileName() { return sourceFileName; }
    public void setSourceFileName(String sourceFileName) { this.sourceFileName = sourceFileName; }

    public static class KeyFrameItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private Integer frameIndex;
        private Double timestampSec;
        private List<PoseAnalyzeVO.KeypointItem> keypoints;
        private String keypointsJson;

        public Integer getFrameIndex() { return frameIndex; }
        public void setFrameIndex(Integer frameIndex) { this.frameIndex = frameIndex; }
        public Double getTimestampSec() { return timestampSec; }
        public void setTimestampSec(Double timestampSec) { this.timestampSec = timestampSec; }
        public List<PoseAnalyzeVO.KeypointItem> getKeypoints() { return keypoints; }
        public void setKeypoints(List<PoseAnalyzeVO.KeypointItem> keypoints) { this.keypoints = keypoints; }
        public String getKeypointsJson() { return keypointsJson; }
        public void setKeypointsJson(String keypointsJson) { this.keypointsJson = keypointsJson; }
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
        private BigDecimal ballVisibleRatio;
        private BigDecimal rimVisibleRatio;
        private BigDecimal releaseRatio;
        private BigDecimal rimApproachRatio;
        private BigDecimal finishRatio;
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
        public BigDecimal getBallVisibleRatio() { return ballVisibleRatio; }
        public void setBallVisibleRatio(BigDecimal ballVisibleRatio) { this.ballVisibleRatio = ballVisibleRatio; }
        public BigDecimal getRimVisibleRatio() { return rimVisibleRatio; }
        public void setRimVisibleRatio(BigDecimal rimVisibleRatio) { this.rimVisibleRatio = rimVisibleRatio; }
        public BigDecimal getReleaseRatio() { return releaseRatio; }
        public void setReleaseRatio(BigDecimal releaseRatio) { this.releaseRatio = releaseRatio; }
        public BigDecimal getRimApproachRatio() { return rimApproachRatio; }
        public void setRimApproachRatio(BigDecimal rimApproachRatio) { this.rimApproachRatio = rimApproachRatio; }
        public BigDecimal getFinishRatio() { return finishRatio; }
        public void setFinishRatio(BigDecimal finishRatio) { this.finishRatio = finishRatio; }
        public String getSummary() { return summary; }
        public void setSummary(String summary) { this.summary = summary; }
        public List<String> getKeyNotes() { return keyNotes; }
        public void setKeyNotes(List<String> keyNotes) { this.keyNotes = keyNotes; }
    }

    public static class SpeedHeatmapItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private String layout;
        private BodyHeatmapItem bodyHeatmap;
        private QuadrantIntensityItem quadrantIntensity;
        private List<TimelineCueItem> timeline;
        private BigDecimal avgSpeed;
        private BigDecimal maxSpeed;
        private Integer totalFrames;
        private String note;

        public String getLayout() { return layout; }
        public void setLayout(String layout) { this.layout = layout; }
        public BodyHeatmapItem getBodyHeatmap() { return bodyHeatmap; }
        public void setBodyHeatmap(BodyHeatmapItem bodyHeatmap) { this.bodyHeatmap = bodyHeatmap; }
        public QuadrantIntensityItem getQuadrantIntensity() { return quadrantIntensity; }
        public void setQuadrantIntensity(QuadrantIntensityItem quadrantIntensity) { this.quadrantIntensity = quadrantIntensity; }
        public List<TimelineCueItem> getTimeline() { return timeline; }
        public void setTimeline(List<TimelineCueItem> timeline) { this.timeline = timeline; }
        public BigDecimal getAvgSpeed() { return avgSpeed; }
        public void setAvgSpeed(BigDecimal avgSpeed) { this.avgSpeed = avgSpeed; }
        public BigDecimal getMaxSpeed() { return maxSpeed; }
        public void setMaxSpeed(BigDecimal maxSpeed) { this.maxSpeed = maxSpeed; }
        public Integer getTotalFrames() { return totalFrames; }
        public void setTotalFrames(Integer totalFrames) { this.totalFrames = totalFrames; }
        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }
    }

    public static class BodyHeatmapItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private Integer rows;
        private Integer cols;
        private List<List<BigDecimal>> grid;
        private List<Integer> peakRegion;
        private String peakLabel;

        public Integer getRows() { return rows; }
        public void setRows(Integer rows) { this.rows = rows; }
        public Integer getCols() { return cols; }
        public void setCols(Integer cols) { this.cols = cols; }
        public List<List<BigDecimal>> getGrid() { return grid; }
        public void setGrid(List<List<BigDecimal>> grid) { this.grid = grid; }
        public List<Integer> getPeakRegion() { return peakRegion; }
        public void setPeakRegion(List<Integer> peakRegion) { this.peakRegion = peakRegion; }
        public String getPeakLabel() { return peakLabel; }
        public void setPeakLabel(String peakLabel) { this.peakLabel = peakLabel; }
    }

    public static class QuadrantIntensityItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private BigDecimal upperLeft;
        private BigDecimal upperRight;
        private BigDecimal lowerLeft;
        private BigDecimal lowerRight;
        private String dominant;

        public BigDecimal getUpperLeft() { return upperLeft; }
        public void setUpperLeft(BigDecimal upperLeft) { this.upperLeft = upperLeft; }
        public BigDecimal getUpperRight() { return upperRight; }
        public void setUpperRight(BigDecimal upperRight) { this.upperRight = upperRight; }
        public BigDecimal getLowerLeft() { return lowerLeft; }
        public void setLowerLeft(BigDecimal lowerLeft) { this.lowerLeft = lowerLeft; }
        public BigDecimal getLowerRight() { return lowerRight; }
        public void setLowerRight(BigDecimal lowerRight) { this.lowerRight = lowerRight; }
        public String getDominant() { return dominant; }
        public void setDominant(String dominant) { this.dominant = dominant; }
    }

    public static class TimelineCueItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private Integer frameIndex;
        private Double timestampSec;
        private BigDecimal poseEnergy;
        private BigDecimal releaseScore;
        private BigDecimal rimScore;
        private BigDecimal controlScore;
        private String dominantQuadrant;
        private String phase;
        private Boolean ballVisible;
        private Boolean rimVisible;

        public Integer getFrameIndex() { return frameIndex; }
        public void setFrameIndex(Integer frameIndex) { this.frameIndex = frameIndex; }
        public Double getTimestampSec() { return timestampSec; }
        public void setTimestampSec(Double timestampSec) { this.timestampSec = timestampSec; }
        public BigDecimal getPoseEnergy() { return poseEnergy; }
        public void setPoseEnergy(BigDecimal poseEnergy) { this.poseEnergy = poseEnergy; }
        public BigDecimal getReleaseScore() { return releaseScore; }
        public void setReleaseScore(BigDecimal releaseScore) { this.releaseScore = releaseScore; }
        public BigDecimal getRimScore() { return rimScore; }
        public void setRimScore(BigDecimal rimScore) { this.rimScore = rimScore; }
        public BigDecimal getControlScore() { return controlScore; }
        public void setControlScore(BigDecimal controlScore) { this.controlScore = controlScore; }
        public String getDominantQuadrant() { return dominantQuadrant; }
        public void setDominantQuadrant(String dominantQuadrant) { this.dominantQuadrant = dominantQuadrant; }
        public String getPhase() { return phase; }
        public void setPhase(String phase) { this.phase = phase; }
        public Boolean getBallVisible() { return ballVisible; }
        public void setBallVisible(Boolean ballVisible) { this.ballVisible = ballVisible; }
        public Boolean getRimVisible() { return rimVisible; }
        public void setRimVisible(Boolean rimVisible) { this.rimVisible = rimVisible; }
    }
}
