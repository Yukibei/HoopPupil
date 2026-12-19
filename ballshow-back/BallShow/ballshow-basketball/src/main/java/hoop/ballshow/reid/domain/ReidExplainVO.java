package hoop.ballshow.reid.domain;

import com.alibaba.fastjson2.annotation.JSONField;

import java.io.Serializable;
import java.util.List;

public class ReidExplainVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    @JSONField(name = "image_url")
    private String imageUrl;

    private String method;

    @JSONField(name = "patch_rows")
    private Integer patchRows;

    @JSONField(name = "patch_cols")
    private Integer patchCols;

    @JSONField(name = "top_regions")
    private List<RegionAttentionItem> topRegions;

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getMethod() { return method; }
    public void setMethod(String method) { this.method = method; }
    public Integer getPatchRows() { return patchRows; }
    public void setPatchRows(Integer patchRows) { this.patchRows = patchRows; }
    public Integer getPatchCols() { return patchCols; }
    public void setPatchCols(Integer patchCols) { this.patchCols = patchCols; }
    public List<RegionAttentionItem> getTopRegions() { return topRegions; }
    public void setTopRegions(List<RegionAttentionItem> topRegions) { this.topRegions = topRegions; }

    public static class RegionAttentionItem implements Serializable
    {
        private static final long serialVersionUID = 1L;

        private String name;

        @JSONField(name = "attention_score")
        private Double attentionScore;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public Double getAttentionScore() { return attentionScore; }
        public void setAttentionScore(Double attentionScore) { this.attentionScore = attentionScore; }
    }
}