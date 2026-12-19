from __future__ import annotations

import logging

import cv2

from app.court.calibrator import CalibrationResult, CourtCalibrator
from app.court.rendering.court_template import FULL_COURT_LENGTH, FULL_COURT_WIDTH
from app.court.support.calibration.candidates import CalibrationFrame, build_candidate_frame_indices, select_best_calibration

logger = logging.getLogger(__name__)


def resolve_video_calibration(
    cap: cv2.VideoCapture,
    fps: float,
    total_frames: int,
    calibrator: CourtCalibrator,
    calibration_mode: str,
    court_type: str,
    search_seconds: float = 8.0,
    max_samples: int = 8,
) -> CalibrationResult:
    if calibration_mode == "manual":
        if not calibrator.is_calibrated:
            raise ValueError("manual mode requires /court/calibrate or /court/calibrate/auto first.")
        return CalibrationResult(
            True,
            source=calibrator.source or "manual",
            inlier_ratio=calibrator.inlier_ratio,
            visible_keypoint_count=calibrator.visible_keypoint_count,
            reprojection_error=calibrator.reprojection_error,
            message="Using existing calibration.",
        )

    samples = sample_calibration_frames(cap, fps, total_frames, search_seconds=search_seconds, max_samples=max_samples)
    if not samples:
        raise ValueError("Failed to sample candidate frames for court calibration.")

    calibration = select_best_calibration(samples=samples, calibrator=calibrator, court_type=court_type)
    if calibration is None:
        calibration = fallback_linear_calibration(samples[0].frame, calibrator).with_frame(
            frame_idx=samples[0].frame_idx,
            time_sec=samples[0].time_sec,
        )
    if not calibration.success:
        raise ValueError("Court calibration failed in both auto and fallback modes.")

    logger.info(
        "Court calibration selected: source=%s frame=%s time_sec=%s visible_keypoints=%d inlier_ratio=%.3f reprojection_error=%s fallback=%s",
        calibration.source,
        calibration.frame_idx,
        format_optional_float(calibration.time_sec),
        calibration.visible_keypoint_count,
        calibration.inlier_ratio,
        format_optional_float(calibration.reprojection_error),
        calibration.source == "linear_fallback",
    )
    return calibration


def sample_calibration_frames(
    cap: cv2.VideoCapture,
    fps: float,
    total_frames: int,
    search_seconds: float = 8.0,
    max_samples: int = 8,
) -> list[CalibrationFrame]:
    samples: list[CalibrationFrame] = []
    for frame_idx in build_candidate_frame_indices(
        total_frames=total_frames,
        fps=fps,
        search_seconds=search_seconds,
        max_samples=max_samples,
    ):
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
        ok, frame = cap.read()
        if not ok or frame is None:
            continue
        samples.append(
            CalibrationFrame(
                frame_idx=frame_idx,
                time_sec=frame_idx / fps if fps > 0 else 0.0,
                frame=frame.copy(),
            )
        )
    return samples


def fallback_linear_calibration(frame, calibrator: CourtCalibrator) -> CalibrationResult:
    height, width = frame.shape[:2]
    return calibrator.calibrate_manual(
        image_points=[(0.0, float(height)), (float(width), float(height)), (float(width), 0.0), (0.0, 0.0)],
        court_points=[(0.0, 0.0), (FULL_COURT_LENGTH, 0.0), (FULL_COURT_LENGTH, FULL_COURT_WIDTH), (0.0, FULL_COURT_WIDTH)],
        source="linear_fallback",
    )


def format_optional_float(value: float | None) -> str:
    return "n/a" if value is None else f"{value:.3f}"

