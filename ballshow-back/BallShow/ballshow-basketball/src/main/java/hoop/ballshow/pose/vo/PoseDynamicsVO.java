package hoop.ballshow.pose.vo;

import com.alibaba.fastjson2.annotation.JSONField;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class PoseDynamicsVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    private DynamicsItem dynamics;
    private VelocityItem velocity;

    @JSONField(name = "cost_ms")
    private Integer costMs;

    public DynamicsItem getDynamics() { return dynamics; }
    public void setDynamics(DynamicsItem dynamics) { this.dynamics = dynamics; }
    public VelocityItem getVelocity() { return velocity; }
    public void setVelocity(VelocityItem velocity) { this.velocity = velocity; }
    public Integer getCostMs() { return costMs; }
    public void setCostMs(Integer costMs) { this.costMs = costMs; }

    public static class DynamicsItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        @JSONField(name = "joint_angles")
        private Map<String, List<BigDecimal>> jointAngles;
        private List<BigDecimal> timestamps;
        private BigDecimal fps;

        @JSONField(name = "total_frames")
        private Integer totalFrames;

        public Map<String, List<BigDecimal>> getJointAngles() { return jointAngles; }
        public void setJointAngles(Map<String, List<BigDecimal>> jointAngles) { this.jointAngles = jointAngles; }
        public List<BigDecimal> getTimestamps() { return timestamps; }
        public void setTimestamps(List<BigDecimal> timestamps) { this.timestamps = timestamps; }
        public BigDecimal getFps() { return fps; }
        public void setFps(BigDecimal fps) { this.fps = fps; }
        public Integer getTotalFrames() { return totalFrames; }
        public void setTotalFrames(Integer totalFrames) { this.totalFrames = totalFrames; }
    }

    public static class VelocityItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private Map<String, List<BigDecimal>> velocities;

        @JSONField(name = "peak_velocity_joint")
        private String peakVelocityJoint;

        @JSONField(name = "peak_velocity_value")
        private BigDecimal peakVelocityValue;

        @JSONField(name = "peak_acceleration_joint")
        private String peakAccelerationJoint;

        @JSONField(name = "peak_acceleration_value")
        private BigDecimal peakAccelerationValue;

        public Map<String, List<BigDecimal>> getVelocities() { return velocities; }
        public void setVelocities(Map<String, List<BigDecimal>> velocities) { this.velocities = velocities; }
        public String getPeakVelocityJoint() { return peakVelocityJoint; }
        public void setPeakVelocityJoint(String peakVelocityJoint) { this.peakVelocityJoint = peakVelocityJoint; }
        public BigDecimal getPeakVelocityValue() { return peakVelocityValue; }
        public void setPeakVelocityValue(BigDecimal peakVelocityValue) { this.peakVelocityValue = peakVelocityValue; }
        public String getPeakAccelerationJoint() { return peakAccelerationJoint; }
        public void setPeakAccelerationJoint(String peakAccelerationJoint) { this.peakAccelerationJoint = peakAccelerationJoint; }
        public BigDecimal getPeakAccelerationValue() { return peakAccelerationValue; }
        public void setPeakAccelerationValue(BigDecimal peakAccelerationValue) { this.peakAccelerationValue = peakAccelerationValue; }
    }
}