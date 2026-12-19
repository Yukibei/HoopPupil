from __future__ import annotations

from dataclasses import dataclass, field, replace
from typing import Literal

import numpy as np

CalibrationSource = Literal["manual", "keypoint", "line", "linear_fallback"]
CourtSide = Literal["auto", "left", "right"]


@dataclass(frozen=True)
class CalibrationResult:
    success: bool
    source: CalibrationSource | None = None
    inlier_ratio: float = 0.0
    visible_keypoint_count: int = 0
    reprojection_error: float | None = None
    message: str = ""
    frame_idx: int | None = None
    time_sec: float | None = None
    homography: np.ndarray | None = field(default=None, repr=False, compare=False)

    def with_frame(self, frame_idx: int, time_sec: float) -> "CalibrationResult":
        return replace(self, frame_idx=frame_idx, time_sec=time_sec)
