from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class ClipRequest(BaseModel):
    clip_type: str = Field(..., description="trim/effect/bgm/subtitle/watermark/enhance")
    input_path: str = Field(..., description="Server local video path")
    output_dir: str | None = Field(default=None, description="Output directory")
    config: dict[str, Any] = Field(default_factory=dict, description="Clip config")


class ClipResponse(BaseModel):
    status: str
    output_path: str | None = None
    duration_sec: float = 0.0
    error: str | None = None
    events: list[dict[str, Any]] | None = None
    segment_count: int | None = None
    cache_path: str | None = None
    phase: str | None = None
