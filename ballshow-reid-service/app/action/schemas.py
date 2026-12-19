"""PP-TSM 动作识别数据模型。"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import TypedDict

from pydantic import BaseModel, Field


# ── 核心预测结果 ──

@dataclass(frozen=True)
class ActionPrediction:
    """单次动作识别结果。"""

    action_id: int
    action_type: str          # "three_pointer", "dunk", "unknown", ...
    action_label: str         # "三分球", "扣篮", "非篮球事件", ...
    confidence: float         # 0.0 - 1.0
    top_k: list[tuple[str, float]] = field(default_factory=list)
    method: str = "pptsm_onnx"

    def to_dict(self) -> dict:
        return {
            "action_id": self.action_id,
            "action_type": self.action_type,
            "action_label": self.action_label,
            "confidence": round(self.confidence, 4),
            "top_k": [
                {"type": t, "confidence": round(c, 4)} for t, c in self.top_k
            ],
            "method": self.method,
        }


# ── API 请求/响应 ──

class ActionClassifyResponse(BaseModel):
    """单视频动作分类响应。"""

    prediction: dict
    video_duration: float = 0.0
    cost_ms: int = 0


class VideoSegment(BaseModel):
    """批量分类请求的视频片段。"""

    video_path: str
    start_sec: float = 0.0
    end_sec: float = -1.0
    segment_id: str | None = None


class BatchClassifyRequest(BaseModel):
    """批量分类请求。"""

    segments: list[VideoSegment] = Field(..., min_length=1, max_length=50)


class BatchClassifyResponse(BaseModel):
    """批量分类响应。"""

    results: list[dict]
    cost_ms: int = 0


# ── 融合结果 ──

@dataclass(frozen=True)
class FusedActionResult:
    """PP-TSM 与规则分类器融合后的结果。"""

    action_type: str       # 6 类空间 (shoot, dribble, pass, defend, layup, dunk)
    action_label: str
    confidence: float
    detail_type: str       # 7 类细分 (three_pointer, two_pointer, ...)
    detail_label: str
    pptsm_confidence: float
    rule_confidence: float
    method: str = "pptsm_fused"

    def to_dict(self) -> dict:
        return {
            "action_type": self.action_type,
            "action_label": self.action_label,
            "confidence": round(self.confidence, 4),
            "detail_type": self.detail_type,
            "detail_label": self.detail_label,
            "pptsm_confidence": round(self.pptsm_confidence, 4),
            "rule_confidence": round(self.rule_confidence, 4),
            "method": self.method,
        }
