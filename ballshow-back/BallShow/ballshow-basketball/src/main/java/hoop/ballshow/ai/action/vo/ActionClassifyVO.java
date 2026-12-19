package hoop.ballshow.ai.action.vo;

import com.alibaba.fastjson2.annotation.JSONField;

/**
 * PP-TSM 动作分类响应 VO
 *
 * @author ballshow
 */
public class ActionClassifyVO
{
    private ActionPredictionVO prediction;

    @JSONField(name = "video_duration")
    private Double videoDuration;

    @JSONField(name = "cost_ms")
    private Integer costMs;

    public ActionPredictionVO getPrediction() { return prediction; }
    public void setPrediction(ActionPredictionVO prediction) { this.prediction = prediction; }
    public Double getVideoDuration() { return videoDuration; }
    public void setVideoDuration(Double videoDuration) { this.videoDuration = videoDuration; }
    public Integer getCostMs() { return costMs; }
    public void setCostMs(Integer costMs) { this.costMs = costMs; }
}
