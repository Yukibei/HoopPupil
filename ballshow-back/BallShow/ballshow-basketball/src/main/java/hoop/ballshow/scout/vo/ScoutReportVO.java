package hoop.ballshow.scout.vo;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;

/**
 * 球探匹配报告VO（返回给前端）
 *
 * @author ballshow
 * @date 2026-03-15
 */
public class ScoutReportVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 报告ID */
    private Long reportId;

    /** 关联任务ID */
    private Long taskId;

    /** 身体素质评分 */
    private BigDecimal bodyScore;

    /** 技术能力评分 */
    private BigDecimal techScore;

    /** 打球风格评分 */
    private BigDecimal styleScore;

    /** 场上表现评分 */
    private BigDecimal courtScore;

    /** 综合评分 */
    private BigDecimal finalScore;

    /** 预估身高(cm) */
    private BigDecimal estHeightCm;

    /** 预估臂展(cm) */
    private BigDecimal estWingspanCm;

    /** 体型分类 */
    private String bodyType;

    /** TOP匹配球星列表 */
    private List<StarMatchItem> topStars;

    /** 球风标签 */
    private List<String> styleTags;

    /** 能力标签 */
    private List<String> abilityTags;

    /** LLM综合评价 */
    private String llmEvaluation;

    /** LLM模型 */
    private String llmModel;

    /** PDF报告路径 */
    private String reportUrl;

    /** 状态: 0处理中 1完成 2失败 */
    private String status;

    /** 处理耗时(ms) */
    private Integer costMs;

    // ========== getter/setter ==========

    public Long getReportId() { return reportId; }
    public void setReportId(Long reportId) { this.reportId = reportId; }
    public Long getTaskId() { return taskId; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }
    public BigDecimal getBodyScore() { return bodyScore; }
    public void setBodyScore(BigDecimal bodyScore) { this.bodyScore = bodyScore; }
    public BigDecimal getTechScore() { return techScore; }
    public void setTechScore(BigDecimal techScore) { this.techScore = techScore; }
    public BigDecimal getStyleScore() { return styleScore; }
    public void setStyleScore(BigDecimal styleScore) { this.styleScore = styleScore; }
    public BigDecimal getCourtScore() { return courtScore; }
    public void setCourtScore(BigDecimal courtScore) { this.courtScore = courtScore; }
    public BigDecimal getFinalScore() { return finalScore; }
    public void setFinalScore(BigDecimal finalScore) { this.finalScore = finalScore; }
    public BigDecimal getEstHeightCm() { return estHeightCm; }
    public void setEstHeightCm(BigDecimal estHeightCm) { this.estHeightCm = estHeightCm; }
    public BigDecimal getEstWingspanCm() { return estWingspanCm; }
    public void setEstWingspanCm(BigDecimal estWingspanCm) { this.estWingspanCm = estWingspanCm; }
    public String getBodyType() { return bodyType; }
    public void setBodyType(String bodyType) { this.bodyType = bodyType; }
    public List<StarMatchItem> getTopStars() { return topStars; }
    public void setTopStars(List<StarMatchItem> topStars) { this.topStars = topStars; }
    public List<String> getStyleTags() { return styleTags; }
    public void setStyleTags(List<String> styleTags) { this.styleTags = styleTags; }
    public List<String> getAbilityTags() { return abilityTags; }
    public void setAbilityTags(List<String> abilityTags) { this.abilityTags = abilityTags; }
    public String getLlmEvaluation() { return llmEvaluation; }
    public void setLlmEvaluation(String llmEvaluation) { this.llmEvaluation = llmEvaluation; }
    public String getLlmModel() { return llmModel; }
    public void setLlmModel(String llmModel) { this.llmModel = llmModel; }
    public String getReportUrl() { return reportUrl; }
    public void setReportUrl(String reportUrl) { this.reportUrl = reportUrl; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Integer getCostMs() { return costMs; }
    public void setCostMs(Integer costMs) { this.costMs = costMs; }

    /**
     * 匹配球星项
     */
    public static class StarMatchItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private Integer rank;
        private String starName;
        private String starNameZh;
        private String position;
        private String team;
        private BigDecimal overallSimilarity;
        private List<DimensionMatchItem> dimensionMatches;
        private String avatarUrl;

        public Integer getRank() { return rank; }
        public void setRank(Integer rank) { this.rank = rank; }
        public String getStarName() { return starName; }
        public void setStarName(String starName) { this.starName = starName; }
        public String getStarNameZh() { return starNameZh; }
        public void setStarNameZh(String starNameZh) { this.starNameZh = starNameZh; }
        public String getPosition() { return position; }
        public void setPosition(String position) { this.position = position; }
        public String getTeam() { return team; }
        public void setTeam(String team) { this.team = team; }
        public BigDecimal getOverallSimilarity() { return overallSimilarity; }
        public void setOverallSimilarity(BigDecimal overallSimilarity) { this.overallSimilarity = overallSimilarity; }
        public List<DimensionMatchItem> getDimensionMatches() { return dimensionMatches; }
        public void setDimensionMatches(List<DimensionMatchItem> dimensionMatches) { this.dimensionMatches = dimensionMatches; }
        public String getAvatarUrl() { return avatarUrl; }
        public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    }

    /**
     * 维度匹配项
     */
    public static class DimensionMatchItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private String dimension;
        private BigDecimal score;
        private BigDecimal weight;
        private String details;

        public String getDimension() { return dimension; }
        public void setDimension(String dimension) { this.dimension = dimension; }
        public BigDecimal getScore() { return score; }
        public void setScore(BigDecimal score) { this.score = score; }
        public BigDecimal getWeight() { return weight; }
        public void setWeight(BigDecimal weight) { this.weight = weight; }
        public String getDetails() { return details; }
        public void setDetails(String details) { this.details = details; }
    }
}
