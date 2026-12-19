from __future__ import annotations

from dataclasses import replace
from pathlib import Path
from typing import Callable

import cv2
import numpy as np

from app.court.calibration.models import CalibrationResult, CalibrationSource, CourtSide


def calibrate_manual(
    self,
    image_points: list[tuple[float, float]],
    court_points: list[tuple[float, float]],
    source: CalibrationSource = "manual",
    visible_keypoint_count: int = 0,
    *,
    cv2_module=cv2,
    compute_reprojection_error_fn: Callable[..., float | None],
) -> CalibrationResult:
    if len(image_points) < 4 or len(court_points) < 4:
        return CalibrationResult(
            False,
            source=source,
            visible_keypoint_count=visible_keypoint_count,
            message="At least 4 point pairs are required.",
        )

    src = np.float32(image_points)
    dst = np.float32(court_points)
    homography, mask = cv2_module.findHomography(src, dst, cv2_module.RANSAC, 5.0)
    if homography is None:
        return CalibrationResult(
            False,
            source=source,
            visible_keypoint_count=visible_keypoint_count,
            message="Homography estimation failed.",
        )

    inlier_ratio = float(mask.sum() / len(mask)) if mask is not None and len(mask) else 0.0
    result = CalibrationResult(
        True,
        source=source,
        inlier_ratio=inlier_ratio,
        visible_keypoint_count=visible_keypoint_count,
        reprojection_error=compute_reprojection_error_fn(src, dst, homography, mask),
        message=f"{source.replace('_', ' ')} calibration succeeded.",
        homography=homography.copy(),
    )
    self.apply_calibration_result(result)
    return result


def apply_calibration_result(self, result: CalibrationResult, *, logger) -> None:
    if not result.success or result.homography is None:
        return

    h_new = result.homography.copy()
    reference = self._homography_history[-1] if self._homography_history else None

    if reference is not None:
        dist = reprojection_distance(reference, h_new)
        if dist < 100.0:
            alpha = self._homography_ema_alpha
            h_new = alpha * h_new + (1.0 - alpha) * reference
            logger.debug(
                "Homography EMA smoothed (alpha=%.2f, reprojection dist=%.1f)",
                alpha,
                dist,
            )
        else:
            logger.info(
                "Homography jump detected (reprojection dist=%.1f), accepting new H directly",
                dist,
            )

    self._homography = h_new
    self._homography_history.append(h_new.copy())
    self._inlier_ratio = result.inlier_ratio
    self._reprojection_error = result.reprojection_error
    self._visible_keypoint_count = result.visible_keypoint_count
    self._source = result.source


def reprojection_distance(h_old: np.ndarray, h_new: np.ndarray, *, cv2_module=cv2) -> float:
    test_pts = np.float32([[320, 288], [640, 288], [960, 288], [640, 480]]).reshape(-1, 1, 2)
    dst_old = cv2_module.perspectiveTransform(test_pts, h_old)
    dst_new = cv2_module.perspectiveTransform(test_pts, h_new)
    return float(np.mean(np.linalg.norm(dst_old - dst_new, axis=2)))


def detect_camera_cut(self, frame: np.ndarray, *, cv2_module=cv2, logger) -> bool:
    gray = cv2_module.cvtColor(frame, cv2_module.COLOR_BGR2GRAY)
    hist = cv2_module.calcHist([gray], [0], None, [256], [0, 256])
    cv2_module.normalize(hist, hist)

    is_cut = False
    if self._prev_frame_hist is not None:
        corr = cv2_module.compareHist(hist, self._prev_frame_hist, cv2_module.HISTCMP_CORREL)
        if corr < 0.7:
            is_cut = True
            self._homography_history.clear()
            self._locked_half_side = None
            logger.info("Camera cut detected (corr=%.3f), homography smoothing reset", corr)

    self._prev_frame_hist = hist
    self._last_camera_cut_detected = is_cut
    return is_cut


def calibrate_auto(
    self,
    frame: np.ndarray,
    court_type: str = "indoor",
    court_side: CourtSide = "auto",
    *,
    logger,
) -> CalibrationResult:
    self.detect_camera_cut(frame)

    keypoint_result = self._calibrate_from_keypoints(frame, preferred_side=court_side)
    if keypoint_result.success:
        return keypoint_result

    line_result = self._calibrate_from_lines(frame, court_type=court_type)
    if line_result.success:
        if keypoint_result.message:
            logger.info("Court keypoint calibration skipped or failed: %s", keypoint_result.message)
        if keypoint_result.visible_keypoint_count > line_result.visible_keypoint_count:
            return replace(line_result, visible_keypoint_count=keypoint_result.visible_keypoint_count)
        return line_result

    reasons = [msg for msg in (keypoint_result.message, line_result.message) if msg]
    return CalibrationResult(
        False,
        visible_keypoint_count=keypoint_result.visible_keypoint_count,
        message=" | ".join(reasons) or "Auto calibration failed.",
    )


def transform_point(self, image_x: float, image_y: float, *, cv2_module=cv2) -> tuple[float, float]:
    if self._homography is None:
        raise RuntimeError("Court calibrator is not calibrated.")
    point = np.float32([[[image_x, image_y]]])
    transformed = cv2_module.perspectiveTransform(point, self._homography)
    return float(transformed[0, 0, 0]), float(transformed[0, 0, 1])


def transform_points(
    self,
    points: list[tuple[float, float]],
    *,
    cv2_module=cv2,
) -> list[tuple[float, float]]:
    if self._homography is None:
        raise RuntimeError("Court calibrator is not calibrated.")
    src = np.float32(points).reshape(-1, 1, 2)
    transformed = cv2_module.perspectiveTransform(src, self._homography)
    return [(float(item[0][0]), float(item[0][1])) for item in transformed]


def get_keypoint_detector(self, *, logger):
    if self._keypoint_detector_checked:
        return self._keypoint_detector

    self._keypoint_detector_checked = True
    model_path = self._resolve_keypoint_model_path()
    if model_path is None:
        return None

    try:
        from app.court.support.calibration.keypoint_detector import CourtKeypointDetector

        self._keypoint_detector = CourtKeypointDetector(model_path=model_path)
    except Exception as exc:
        self._keypoint_detector_error = f"Failed to load court keypoint model: {exc}"
        logger.exception("Failed to initialize CourtKeypointDetector from %s", model_path)
        self._keypoint_detector = None
    return self._keypoint_detector


def resolve_keypoint_model_path_for_calibrator(
    self,
    *,
    service_root: Path,
    path_resolver,
    env_value: str,
    logger,
) -> Path | None:
    resolution = path_resolver(
        service_root=service_root,
        env_value=env_value,
        allow_latest_best=True,
    )
    self._keypoint_detector_error = resolution.message
    if resolution.source == "latest_best" and resolution.path is not None:
        logger.info("Using latest available court keypoint model: %s", resolution.path)
    return resolution.path
