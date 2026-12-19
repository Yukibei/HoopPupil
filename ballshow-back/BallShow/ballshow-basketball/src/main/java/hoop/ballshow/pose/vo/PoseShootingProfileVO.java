package hoop.ballshow.pose.vo;

import com.alibaba.fastjson2.annotation.JSONField;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class PoseShootingProfileVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    @JSONField(name = "total_shots")
    private Integer totalShots;

    @JSONField(name = "avg_similarity")
    private BigDecimal avgSimilarity;

    @JSONField(name = "consistency_score")
    private BigDecimal consistencyScore;

    @JSONField(name = "joint_avg_deviation")
    private Map<String, BigDecimal> jointAvgDeviation;

    @JSONField(name = "joint_std_deviation")
    private Map<String, BigDecimal> jointStdDeviation;

    @JSONField(name = "joint_avg_similarity")
    private Map<String, BigDecimal> jointAvgSimilarity;

    @JSONField(name = "strongest_joint")
    private String strongestJoint;

    @JSONField(name = "weakest_joint")
    private String weakestJoint;

    private List<String> suggestions;

    @JSONField(name = "cost_ms")
    private Integer costMs;

    public Integer getTotalShots() { return totalShots; }
    public void setTotalShots(Integer totalShots) { this.totalShots = totalShots; }
    public BigDecimal getAvgSimilarity() { return avgSimilarity; }
    public void setAvgSimilarity(BigDecimal avgSimilarity) { this.avgSimilarity = avgSimilarity; }
    public BigDecimal getConsistencyScore() { return consistencyScore; }
    public void setConsistencyScore(BigDecimal consistencyScore) { this.consistencyScore = consistencyScore; }
    public Map<String, BigDecimal> getJointAvgDeviation() { return jointAvgDeviation; }
    public void setJointAvgDeviation(Map<String, BigDecimal> jointAvgDeviation) { this.jointAvgDeviation = jointAvgDeviation; }
    public Map<String, BigDecimal> getJointStdDeviation() { return jointStdDeviation; }
    public void setJointStdDeviation(Map<String, BigDecimal> jointStdDeviation) { this.jointStdDeviation = jointStdDeviation; }
    public Map<String, BigDecimal> getJointAvgSimilarity() { return jointAvgSimilarity; }
    public void setJointAvgSimilarity(Map<String, BigDecimal> jointAvgSimilarity) { this.jointAvgSimilarity = jointAvgSimilarity; }
    public String getStrongestJoint() { return strongestJoint; }
    public void setStrongestJoint(String strongestJoint) { this.strongestJoint = strongestJoint; }
    public String getWeakestJoint() { return weakestJoint; }
    public void setWeakestJoint(String weakestJoint) { this.weakestJoint = weakestJoint; }
    public List<String> getSuggestions() { return suggestions; }
    public void setSuggestions(List<String> suggestions) { this.suggestions = suggestions; }
    public Integer getCostMs() { return costMs; }
    public void setCostMs(Integer costMs) { this.costMs = costMs; }
}