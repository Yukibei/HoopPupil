from __future__ import annotations

from dataclasses import dataclass
from typing import TypedDict


class ScoreEventPayload(TypedDict, total=False):
    frame_idx: int
    time_sec: float
    person_id: int | None
    gallery_player_id: int | None
    gallery_img_id: str | None
    confidence: float
    level: str
    trigger: str
    is_highlight: bool
    # PP-TSM 动作识别增强字段
    action_type: str | None
    action_confidence: float | None


@dataclass
class ScoringResult:
    """Scoring pipeline result for clip adapter."""

    output_path: str
    duration_sec: float
    segment_count: int
    events: list[ScoreEventPayload]
    cache_path: str = ""
    phase: str = "done"
