"""投篮分析模块的强类型定义。"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass
class ShotEvent:
    """单次投篮检测事件。"""

    frame_index: int
    timestamp_sec: float
    cluster_id: int
    zone_code: str
    action_score: float | None
    hip_x: float | None
    hip_y: float | None
    frame_img_base64: str | None = None
    shot_detail_type: str | None = None    # PP-TSM 细分类型 (three_pointer/two_pointer/free_throw)
    shot_detail_label: str | None = None   # 中文标签
    shot_detail_confidence: float | None = None

    def to_dict(self) -> dict[str, Any]:
        d: dict[str, Any] = {
            "frame_index": self.frame_index,
            "timestamp_sec": round(self.timestamp_sec, 4),
            "cluster_id": self.cluster_id,
            "zone_code": self.zone_code,
            "action_score": round(self.action_score, 2) if self.action_score is not None else None,
            "hip_x": round(self.hip_x, 4) if self.hip_x is not None else None,
            "hip_y": round(self.hip_y, 4) if self.hip_y is not None else None,
        }
        if self.frame_img_base64:
            d["frame_img_base64"] = self.frame_img_base64
        if self.shot_detail_type:
            d["shot_detail_type"] = self.shot_detail_type
            d["shot_detail_label"] = self.shot_detail_label
            d["shot_detail_confidence"] = round(self.shot_detail_confidence, 3) if self.shot_detail_confidence else None
        return d


@dataclass
class ClusterInfo:
    """聚类信息：同一球员的多个投篮归为一组。"""

    cluster_id: int
    count: int
    representative_frame_base64: str | None = None

    def to_dict(self) -> dict[str, Any]:
        d: dict[str, Any] = {
            "cluster_id": self.cluster_id,
            "count": self.count,
        }
        if self.representative_frame_base64:
            d["representative_frame_base64"] = self.representative_frame_base64
        return d


@dataclass
class ShotAnalysisResult:
    """投篮分析 API 完整响应。"""

    events: list[ShotEvent]
    clusters: list[ClusterInfo]
    total_frames_processed: int
    total_shots_detected: int
    cost_ms: int

    def to_dict(self) -> dict[str, Any]:
        return {
            "events": [e.to_dict() for e in self.events],
            "clusters": [c.to_dict() for c in self.clusters],
            "total_frames_processed": self.total_frames_processed,
            "total_shots_detected": self.total_shots_detected,
            "cost_ms": self.cost_ms,
        }
