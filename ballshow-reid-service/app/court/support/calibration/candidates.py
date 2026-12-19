from __future__ import annotations

from dataclasses import dataclass, replace
from typing import Protocol, Sequence

import numpy as np

from app.court.calibrator import CalibrationResult, CalibrationSource

_SOURCE_PRIORITY: dict[CalibrationSource | None, int] = {
    None: 0,
    "linear_fallback": 1,
    "line": 2,
    "keypoint": 3,
    "manual": 4,
}


@dataclass(frozen=True)
class CalibrationFrame:
    frame_idx: int
    time_sec: float
    frame: np.ndarray


class AutoCalibratorLike(Protocol):
    def calibrate_auto(self, frame: np.ndarray, court_type: str = "indoor") -> CalibrationResult: ...

    def apply_calibration_result(self, result: CalibrationResult) -> None: ...


def build_candidate_frame_indices(
    total_frames: int,
    fps: float,
    search_seconds: float = 8.0,
    max_samples: int = 8,
) -> list[int]:
    if total_frames <= 0:
        return []

    safe_fps = fps if fps > 0 else 30.0
    end_frame = min(total_frames - 1, max(0, int(round(search_seconds * safe_fps))))
    sample_count = min(max_samples, end_frame + 1)
    if sample_count <= 1:
        return [0]

    indices: list[int] = []
    for position in range(sample_count):
        frame_idx = round(position * end_frame / (sample_count - 1))
        if not indices or frame_idx != indices[-1]:
            indices.append(frame_idx)
    return indices


def select_best_calibration(
    samples: Sequence[CalibrationFrame],
    calibrator: AutoCalibratorLike,
    court_type: str = "indoor",
) -> CalibrationResult | None:
    best_result: CalibrationResult | None = None
    for sample in samples:
        result = calibrator.calibrate_auto(sample.frame, court_type=court_type)
        if not result.success:
            continue
        candidate = replace(result, frame_idx=sample.frame_idx, time_sec=sample.time_sec)
        if best_result is None or _candidate_rank(candidate) > _candidate_rank(best_result):
            best_result = candidate

    if best_result is not None:
        calibrator.apply_calibration_result(best_result)
    return best_result


def _candidate_rank(result: CalibrationResult) -> tuple[int, int, float, float, int]:
    error_score = -(result.reprojection_error if result.reprojection_error is not None else 1e9)
    return (
        _SOURCE_PRIORITY.get(result.source, 0),
        result.visible_keypoint_count,
        result.inlier_ratio,
        error_score,
        -int(result.frame_idx or 0),
    )
