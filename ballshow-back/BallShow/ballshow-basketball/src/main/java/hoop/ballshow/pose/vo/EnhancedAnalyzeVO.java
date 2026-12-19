package hoop.ballshow.pose.vo;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;

/**
 * 增强版动作分析结果VO（含技术评分、安全诊断、LLM建议）
 *
 * @author ballshow
 * @date 2026-03-15
 */
public class EnhancedAnalyzeVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 任务ID */
    private Long taskId;

    /** 动作类型(英文) */
    private String actionType;

    /** 动作类型(中文) */
    private String actionLabel;

    /** 动作评分 0-100 */
    private BigDecimal actionScore;

    /** 技术分 0-100 */
    private BigDecimal techScore;

    /** 安全分 0-100 */
    private BigDecimal safetyScore;

    /** 综合分 0-100 */
    private BigDecimal finalScore;

    /** 17关键点列表 */
    private List<PoseAnalyzeVO.KeypointItem> keypoints;

    /** 动作分解步骤 */
    private List<String> actionSteps;

    /** 分阶段分析列表 */
    private List<StageItem> stageAnalyses;

    /** 安全诊断列表 */
    private List<DiagnosisItem> safetyDiagnoses;

    /** LLM综合建议 */
    private String llmAdvice;

    /** LLM模型名称 */
    private String llmModel;

    /** 处理耗时(ms) */
    private Integer costMs;

    // ========== getter/setter ==========

    public Long getTaskId() { return taskId; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }
    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }
    public String getActionLabel() { return actionLabel; }
    public void setActionLabel(String actionLabel) { this.actionLabel = actionLabel; }
    public BigDecimal getActionScore() { return actionScore; }
    public void setActionScore(BigDecimal actionScore) { this.actionScore = actionScore; }
    public BigDecimal getTechScore() { return techScore; }
    public void setTechScore(BigDecimal techScore) { this.techScore = techScore; }
    public BigDecimal getSafetyScore() { return safetyScore; }
    public void setSafetyScore(BigDecimal safetyScore) { this.safetyScore = safetyScore; }
    public BigDecimal getFinalScore() { return finalScore; }
    public void setFinalScore(BigDecimal finalScore) { this.finalScore = finalScore; }
    public List<PoseAnalyzeVO.KeypointItem> getKeypoints() { return keypoints; }
    public void setKeypoints(List<PoseAnalyzeVO.KeypointItem> keypoints) { this.keypoints = keypoints; }
    public List<String> getActionSteps() { return actionSteps; }
    public void setActionSteps(List<String> actionSteps) { this.actionSteps = actionSteps; }
    public List<StageItem> getStageAnalyses() { return stageAnalyses; }
    public void setStageAnalyses(List<StageItem> stageAnalyses) { this.stageAnalyses = stageAnalyses; }
    public List<DiagnosisItem> getSafetyDiagnoses() { return safetyDiagnoses; }
    public void setSafetyDiagnoses(List<DiagnosisItem> safetyDiagnoses) { this.safetyDiagnoses = safetyDiagnoses; }
    public String getLlmAdvice() { return llmAdvice; }
    public void setLlmAdvice(String llmAdvice) { this.llmAdvice = llmAdvice; }
    public String getLlmModel() { return llmModel; }
    public void setLlmModel(String llmModel) { this.llmModel = llmModel; }
    public Integer getCostMs() { return costMs; }
    public void setCostMs(Integer costMs) { this.costMs = costMs; }

    /**
     * 分阶段分析项
     */
    public static class StageItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        /** 阶段名称 */
        private String stageName;

        /** 阶段序号 */
        private Integer stageIndex;

        /** 用户该阶段评分 */
        private BigDecimal userScore;

        /** 标准参考评分 */
        private BigDecimal standardScore;

        /** 偏差描述 */
        private String deviation;

        /** 改进建议 */
        private String suggestion;

        public String getStageName() { return stageName; }
        public void setStageName(String stageName) { this.stageName = stageName; }
        public Integer getStageIndex() { return stageIndex; }
        public void setStageIndex(Integer stageIndex) { this.stageIndex = stageIndex; }
        public BigDecimal getUserScore() { return userScore; }
        public void setUserScore(BigDecimal userScore) { this.userScore = userScore; }
        public BigDecimal getStandardScore() { return standardScore; }
        public void setStandardScore(BigDecimal standardScore) { this.standardScore = standardScore; }
        public String getDeviation() { return deviation; }
        public void setDeviation(String deviation) { this.deviation = deviation; }
        public String getSuggestion() { return suggestion; }
        public void setSuggestion(String suggestion) { this.suggestion = suggestion; }
    }

    /**
     * 安全诊断项
     */
    public static class DiagnosisItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        /** 关节名称 */
        private String jointName;

        /** 当前角度 */
        private BigDecimal currentAngle;

        /** 安全范围下限 */
        private BigDecimal safeRangeMin;

        /** 安全范围上限 */
        private BigDecimal safeRangeMax;

        /** 风险等级: low/medium/high */
        private String riskLevel;

        /** 可能导致的伤病类型 */
        private String injuryType;

        /** 改进建议 */
        private String suggestion;

        public String getJointName() { return jointName; }
        public void setJointName(String jointName) { this.jointName = jointName; }
        public BigDecimal getCurrentAngle() { return currentAngle; }
        public void setCurrentAngle(BigDecimal currentAngle) { this.currentAngle = currentAngle; }
        public BigDecimal getSafeRangeMin() { return safeRangeMin; }
        public void setSafeRangeMin(BigDecimal safeRangeMin) { this.safeRangeMin = safeRangeMin; }
        public BigDecimal getSafeRangeMax() { return safeRangeMax; }
        public void setSafeRangeMax(BigDecimal safeRangeMax) { this.safeRangeMax = safeRangeMax; }
        public String getRiskLevel() { return riskLevel; }
        public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }
        public String getInjuryType() { return injuryType; }
        public void setInjuryType(String injuryType) { this.injuryType = injuryType; }
        public String getSuggestion() { return suggestion; }
        public void setSuggestion(String suggestion) { this.suggestion = suggestion; }
    }
}
