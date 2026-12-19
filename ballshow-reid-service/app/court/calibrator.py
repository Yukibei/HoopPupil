from __future__ import annotations

import collections
import logging
import os
from pathlib import Path
from typing import Optional

import cv2
import numpy as np

from app.court.calibration.keypoints import (
    calibrate_from_keypoints,
    pick_best_half,
    pick_half_by_inverse_rim,
    score_half_candidates,
    score_inverse_rim_projection,
    try_homography,
)
from app.court.calibration.lines import calibrate_from_lines
from app.court.calibration.models import CalibrationResult, CalibrationSource, CourtSide
from app.court.calibration.runtime import (
    apply_calibration_result,
    calibrate_auto,
    calibrate_manual,
    detect_camera_cut,
    get_keypoint_detector,
    reprojection_distance,
    resolve_keypoint_model_path_for_calibrator,
    transform_point,
    transform_points,
)
from app.court.keypoint_model import KEYPOINT_MODEL_ENV, resolve_keypoint_model_path
from app.court.support.calibration.geometry import (
    bottom_first_corners,
    compute_reprojection_error,
    full_court_corners,
    line_intersection,
    order_corners,
    select_diverse_points,
)
from app.court.support.court_keypoints import FULL_COURT_KEYPOINTS

logger = logging.getLogger(__name__)


class CourtCalibrator:
    """Estimate a homography between image points and court coordinates."""

    _HALF_RIM_KEYPOINT_IDS: dict[str, int] = {"left": 6, "right": 26}
    _MIDCOURT_IDS = {15, 16, 17}
    _LEFT_MAX_ID = 14
    _RIGHT_MIN_ID = 18

    def __init__(self, homography_ema_alpha: float = 0.8) -> None:
        self._homography: Optional[np.ndarray] = None
        self._inlier_ratio: float = 0.0
        self._reprojection_error: float | None = None
        self._visible_keypoint_count: int = 0
        self._source: CalibrationSource | None = None
        self._keypoint_detector = None
        self._keypoint_detector_checked = False
        self._keypoint_detector_error = ""
        self._homography_ema_alpha = float(np.clip(homography_ema_alpha, 0.0, 1.0))
        self._homography_history: collections.deque[np.ndarray] = collections.deque(maxlen=5)
        self._prev_frame_hist: np.ndarray | None = None
        self._last_camera_cut_detected = False
        self._locked_half_side: str | None = None

    @property
    def is_calibrated(self) -> bool:
        return self._homography is not None

    @property
    def inlier_ratio(self) -> float:
        return self._inlier_ratio

    @property
    def reprojection_error(self) -> float | None:
        return self._reprojection_error

    @property
    def visible_keypoint_count(self) -> int:
        return self._visible_keypoint_count

    @property
    def source(self) -> CalibrationSource | None:
        return self._source

    @property
    def last_camera_cut_detected(self) -> bool:
        return self._last_camera_cut_detected

    def calibrate_manual(
        self,
        image_points: list[tuple[float, float]],
        court_points: list[tuple[float, float]],
        source: CalibrationSource = "manual",
        visible_keypoint_count: int = 0,
    ) -> CalibrationResult:
        return calibrate_manual(
            self,
            image_points,
            court_points,
            source=source,
            visible_keypoint_count=visible_keypoint_count,
            cv2_module=cv2,
            compute_reprojection_error_fn=compute_reprojection_error,
        )

    def apply_calibration_result(self, result: CalibrationResult) -> None:
        apply_calibration_result(self, result, logger=logger)

    @staticmethod
    def _reprojection_distance(h_old: np.ndarray, h_new: np.ndarray) -> float:
        return reprojection_distance(h_old, h_new, cv2_module=cv2)

    def detect_camera_cut(self, frame: np.ndarray) -> bool:
        return detect_camera_cut(self, frame, cv2_module=cv2, logger=logger)

    def calibrate_auto(
        self,
        frame: np.ndarray,
        court_type: str = "indoor",
        court_side: CourtSide = "auto",
    ) -> CalibrationResult:
        return calibrate_auto(self, frame, court_type=court_type, court_side=court_side, logger=logger)

    def transform_point(self, image_x: float, image_y: float) -> tuple[float, float]:
        return transform_point(self, image_x, image_y, cv2_module=cv2)

    def transform_points(self, points: list[tuple[float, float]]) -> list[tuple[float, float]]:
        return transform_points(self, points, cv2_module=cv2)

    def _calibrate_from_keypoints(
        self,
        frame: np.ndarray,
        preferred_side: CourtSide = "auto",
    ) -> CalibrationResult:
        return calibrate_from_keypoints(
            self,
            frame,
            preferred_side=preferred_side,
            full_court_keypoints=FULL_COURT_KEYPOINTS,
            logger=logger,
        )

    def _try_homography(
        self,
        image_points: list[tuple[float, float]],
        court_points: list[tuple[float, float]],
        visible_count: int,
    ) -> CalibrationResult | None:
        return try_homography(
            self,
            image_points,
            court_points,
            visible_count,
            cv2_module=cv2,
        )

    def _pick_best_half(
        self,
        frame: np.ndarray,
        left_img: list[tuple[float, float]],
        left_court: list[tuple[float, float]],
        right_img: list[tuple[float, float]],
        right_court: list[tuple[float, float]],
        visible_count: int,
        preferred_side: CourtSide = "auto",
    ) -> CalibrationResult:
        return pick_best_half(
            self,
            frame,
            left_img,
            left_court,
            right_img,
            right_court,
            visible_count,
            preferred_side=preferred_side,
            cv2_module=cv2,
            compute_reprojection_error_fn=compute_reprojection_error,
            logger=logger,
        )

    def _pick_half_by_inverse_rim(self, frame: np.ndarray, candidates):
        return pick_half_by_inverse_rim(self, frame, candidates, logger=logger)

    def _score_inverse_rim_projection(
        self,
        frame: np.ndarray,
        label: str,
        homography: np.ndarray,
    ) -> tuple[float, tuple[float, float]] | None:
        return score_inverse_rim_projection(
            self,
            frame,
            label,
            homography,
            full_court_keypoints=FULL_COURT_KEYPOINTS,
            cv2_module=cv2,
        )

    @staticmethod
    def _score_half_candidates(frame: np.ndarray, candidates):
        return score_half_candidates(frame, candidates, cv2_module=cv2, logger=logger)

    def _calibrate_from_lines(self, frame: np.ndarray, court_type: str = "indoor") -> CalibrationResult:
        return calibrate_from_lines(
            self,
            frame,
            court_type=court_type,
            cv2_module=cv2,
            line_intersection_fn=line_intersection,
            select_diverse_points_fn=select_diverse_points,
            order_corners_fn=order_corners,
            bottom_first_corners_fn=bottom_first_corners,
            full_court_corners_fn=full_court_corners,
        )

    def _get_keypoint_detector(self):
        return get_keypoint_detector(self, logger=logger)

    def _resolve_keypoint_model_path(self) -> Path | None:
        return resolve_keypoint_model_path_for_calibrator(
            self,
            service_root=Path(__file__).resolve().parents[2],
            path_resolver=resolve_keypoint_model_path,
            env_value=os.getenv(KEYPOINT_MODEL_ENV, ""),
            logger=logger,
        )
