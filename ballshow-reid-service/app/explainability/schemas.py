from __future__ import annotations

from pydantic import BaseModel, Field


class RegionAttention(BaseModel):
    name: str = Field(..., description="高注意力区域名称")
    attention_score: float = Field(..., description="区域平均注意力分数")


class AttentionMapResponse(BaseModel):
    image_url: str = Field(..., description="热力图访问地址")
    method: str = Field(..., description="注意力图计算方法")
    patch_rows: int = Field(..., description="ViT patch 网格行数")
    patch_cols: int = Field(..., description="ViT patch 网格列数")
    top_regions: list[RegionAttention] = Field(..., description="高注意力区域排名")


class AttentionMapSideResponse(AttentionMapResponse):
    source_url: str = Field("", description="原图访问地址")


class ExplainCompareMetrics(BaseModel):
    overlap_ratio: float = Field(..., description="共同关注区域占比")
    attention_gap: float = Field(..., description="左右主热区得分差值")
    evidence_score: float = Field(..., description="综合证据强度")


class ExplainCompareDiff(BaseModel):
    summary: str = Field(..., description="差异摘要")
    focus_shift: str = Field(..., description="焦点偏移描述")
    supports_match: bool = Field(..., description="是否支持匹配")
    metrics: ExplainCompareMetrics
    shared_regions: list[str] = Field(default_factory=list, description="双侧共同关注区域")
    left_only_regions: list[str] = Field(default_factory=list, description="左图偏重区域")
    right_only_regions: list[str] = Field(default_factory=list, description="右图偏重区域")


class ExplainCompareResponse(BaseModel):
    left: AttentionMapSideResponse
    right: AttentionMapSideResponse
    diff: ExplainCompareDiff
