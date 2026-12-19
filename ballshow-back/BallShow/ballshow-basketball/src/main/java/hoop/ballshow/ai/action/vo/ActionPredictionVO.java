package hoop.ballshow.ai.action.vo;

import com.alibaba.fastjson2.annotation.JSONField;

import java.util.List;

/**
 * PP-TSM 动作识别预测结果
 *
 * @author ballshow
 */
public class ActionPredictionVO
{
    @JSONField(name = "action_id")
    private Integer actionId;

    @JSONField(name = "action_type")
    private String actionType;

    @JSONField(name = "action_label")
    private String actionLabel;

    private Double confidence;

    @JSONField(name = "top_k")
    private List<TopKItem> topK;

    private String method;

    public Integer getActionId() { return actionId; }
    public void setActionId(Integer actionId) { this.actionId = actionId; }
    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }
    public String getActionLabel() { return actionLabel; }
    public void setActionLabel(String actionLabel) { this.actionLabel = actionLabel; }
    public Double getConfidence() { return confidence; }
    public void setConfidence(Double confidence) { this.confidence = confidence; }
    public List<TopKItem> getTopK() { return topK; }
    public void setTopK(List<TopKItem> topK) { this.topK = topK; }
    public String getMethod() { return method; }
    public void setMethod(String method) { this.method = method; }

    public static class TopKItem
    {
        private String type;
        private Double confidence;

        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public Double getConfidence() { return confidence; }
        public void setConfidence(Double confidence) { this.confidence = confidence; }
    }
}
