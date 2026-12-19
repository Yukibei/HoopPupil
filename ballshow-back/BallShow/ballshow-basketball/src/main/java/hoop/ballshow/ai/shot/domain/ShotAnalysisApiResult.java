package hoop.ballshow.ai.shot.domain;

import com.alibaba.fastjson2.annotation.JSONField;

import java.util.List;

/**
 * Python /shot/analyze-video 接口返回结构
 *
 * @author ballshow
 */
public class ShotAnalysisApiResult
{
    private List<EventItem> events;
    private List<ClusterItem> clusters;
    @JSONField(name = "total_frames_processed")
    private Integer totalFramesProcessed;
    @JSONField(name = "total_shots_detected")
    private Integer totalShotsDetected;
    @JSONField(name = "cost_ms")
    private Integer costMs;

    public List<EventItem> getEvents() { return events; }
    public void setEvents(List<EventItem> events) { this.events = events; }
    public List<ClusterItem> getClusters() { return clusters; }
    public void setClusters(List<ClusterItem> clusters) { this.clusters = clusters; }
    public Integer getTotalFramesProcessed() { return totalFramesProcessed; }
    public void setTotalFramesProcessed(Integer totalFramesProcessed) { this.totalFramesProcessed = totalFramesProcessed; }
    public Integer getTotalShotsDetected() { return totalShotsDetected; }
    public void setTotalShotsDetected(Integer totalShotsDetected) { this.totalShotsDetected = totalShotsDetected; }
    public Integer getCostMs() { return costMs; }
    public void setCostMs(Integer costMs) { this.costMs = costMs; }

    public static class EventItem
    {
        @JSONField(name = "frame_index")
        private Integer frameIndex;
        @JSONField(name = "timestamp_sec")
        private Double timestampSec;
        @JSONField(name = "cluster_id")
        private Integer clusterId;
        @JSONField(name = "zone_code")
        private String zoneCode;
        @JSONField(name = "action_score")
        private Double actionScore;
        @JSONField(name = "hip_x")
        private Double hipX;
        @JSONField(name = "hip_y")
        private Double hipY;
        @JSONField(name = "frame_img_base64")
        private String frameImgBase64;
        @JSONField(name = "shot_detail_type")
        private String shotDetailType;
        @JSONField(name = "shot_detail_label")
        private String shotDetailLabel;
        @JSONField(name = "shot_detail_confidence")
        private Double shotDetailConfidence;

        public Integer getFrameIndex() { return frameIndex; }
        public void setFrameIndex(Integer frameIndex) { this.frameIndex = frameIndex; }
        public Double getTimestampSec() { return timestampSec; }
        public void setTimestampSec(Double timestampSec) { this.timestampSec = timestampSec; }
        public Integer getClusterId() { return clusterId; }
        public void setClusterId(Integer clusterId) { this.clusterId = clusterId; }
        public String getZoneCode() { return zoneCode; }
        public void setZoneCode(String zoneCode) { this.zoneCode = zoneCode; }
        public Double getActionScore() { return actionScore; }
        public void setActionScore(Double actionScore) { this.actionScore = actionScore; }
        public Double getHipX() { return hipX; }
        public void setHipX(Double hipX) { this.hipX = hipX; }
        public Double getHipY() { return hipY; }
        public void setHipY(Double hipY) { this.hipY = hipY; }
        public String getFrameImgBase64() { return frameImgBase64; }
        public void setFrameImgBase64(String frameImgBase64) { this.frameImgBase64 = frameImgBase64; }
        public String getShotDetailType() { return shotDetailType; }
        public void setShotDetailType(String shotDetailType) { this.shotDetailType = shotDetailType; }
        public String getShotDetailLabel() { return shotDetailLabel; }
        public void setShotDetailLabel(String shotDetailLabel) { this.shotDetailLabel = shotDetailLabel; }
        public Double getShotDetailConfidence() { return shotDetailConfidence; }
        public void setShotDetailConfidence(Double shotDetailConfidence) { this.shotDetailConfidence = shotDetailConfidence; }
    }

    public static class ClusterItem
    {
        @JSONField(name = "cluster_id")
        private Integer clusterId;
        private Integer count;
        @JSONField(name = "representative_frame_base64")
        private String representativeFrameBase64;

        public Integer getClusterId() { return clusterId; }
        public void setClusterId(Integer clusterId) { this.clusterId = clusterId; }
        public Integer getCount() { return count; }
        public void setCount(Integer count) { this.count = count; }
        public String getRepresentativeFrameBase64() { return representativeFrameBase64; }
        public void setRepresentativeFrameBase64(String representativeFrameBase64) { this.representativeFrameBase64 = representativeFrameBase64; }
    }
}
