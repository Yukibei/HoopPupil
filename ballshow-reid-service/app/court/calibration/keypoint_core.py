from __future__ import annotations

from dataclasses import replace

import cv2
import numpy as np

from app.court.calibration.models import CalibrationResult, CourtSide


def calibrate_from_keypoints(
    self,
    frame: np.ndarray,
    preferred_side: CourtSide = "auto",
    *,
    full_court_keypoints: list[tuple[float, float]],
    logger,
) -> CalibrationResult:
    """Calibrate using semantic keypoint IDs mapped to court coordinates."""
    detector = self._get_keypoint_detector()
    if detector is None:
        return CalibrationResult(False, source="keypoint", message=self._keypoint_detector_error)

    prediction = detector.predict(frame)
    if prediction is None:
        return CalibrationResult(False, source="keypoint", message="Keypoint calibration found no court keypoints.")

    indexed_points = prediction.visible_indexed_points
    visible_count = len(indexed_points)
    if visible_count < 4:
        return CalibrationResult(
            False,
            source="keypoint",
            visible_keypoint_count=visible_count,
            message=f"Keypoint calibration needs >= 4 visible points, got {visible_count}.",
        )

    left_img: list[tuple[float, float]] = []
    left_court: list[tuple[float, float]] = []
    right_img: list[tuple[float, float]] = []
    right_court: list[tuple[float, float]] = []
    mid_img: list[tuple[float, float]] = []
    mid_court: list[tuple[float, float]] = []

    for kp_id, img_x, img_y in indexed_points:
        if kp_id >= len(full_court_keypoints):
            logger.warning("Keypoint ID %d out of range, skipped.", kp_id)
            continue
        court_pt = full_court_keypoints[kp_id]
        if kp_id in self._MIDCOURT_IDS:
            mid_img.append((img_x, img_y))
            mid_court.append(court_pt)
        elif kp_id <= self._LEFT_MAX_ID:
            left_img.append((img_x, img_y))
            left_court.append(court_pt)
        else:
            right_img.append((img_x, img_y))
            right_court.append(court_pt)

    if len(left_img) >= 4 and len(right_img) >= 4 and not mid_img:
        result = self._pick_best_half(
            frame,
            left_img,
            left_court,
            right_img,
            right_court,
            visible_count,
            preferred_side=preferred_side,
        )
    else:
        result = self._try_homography(
            left_img + mid_img + right_img,
            left_court + mid_court + right_court,
            visible_count,
        )

    if result is None or not result.success:
        return CalibrationResult(
            False,
            source="keypoint",
            visible_keypoint_count=visible_count,
            message=f"Keypoint calibration failed: {result.message if result else 'no valid set'}",
        )
    return replace(result, message="Keypoint calibration succeeded.")


def try_homography(
    self,
    image_points: list[tuple[float, float]],
    court_points: list[tuple[float, float]],
    visible_count: int,
    *,
    cv2_module=cv2,
) -> CalibrationResult | None:
    if len(image_points) < 4:
        return None
    pts = np.float32(image_points)
    area = cv2_module.contourArea(pts.reshape(-1, 1, 2).astype(np.float32))
    if area < 100.0:
        return CalibrationResult(
            False,
            source="keypoint",
            visible_keypoint_count=visible_count,
            message="Keypoint calibration: points are nearly collinear.",
        )
    return self.calibrate_manual(
        image_points,
        court_points,
        source="keypoint",
        visible_keypoint_count=visible_count,
    )