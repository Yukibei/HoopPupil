from __future__ import annotations

from typing import Callable

import cv2
import numpy as np

from app.court.calibration.models import CalibrationResult, CourtSide


def pick_best_half(
    self,
    frame: np.ndarray,
    left_img: list[tuple[float, float]],
    left_court: list[tuple[float, float]],
    right_img: list[tuple[float, float]],
    right_court: list[tuple[float, float]],
    visible_count: int,
    preferred_side: CourtSide = "auto",
    *,
    cv2_module=cv2,
    compute_reprojection_error_fn: Callable[..., float | None],
    logger,
) -> CalibrationResult:
    candidates: list[tuple[str, CalibrationResult, np.ndarray]] = []

    for label, img_pts, court_pts in (("left", left_img, left_court), ("right", right_img, right_court)):
        src = np.float32(img_pts)
        dst = np.float32(court_pts)
        homography, mask = cv2_module.findHomography(src, dst, cv2_module.RANSAC, 5.0)
        if homography is None:
            continue
        inlier_ratio = float(mask.sum() / len(mask)) if mask is not None else 0.0
        err = compute_reprojection_error_fn(src, dst, homography, mask)
        det = np.linalg.det(homography)
        if det < 0:
            logger.debug("Half-court %s rejected: negative determinant (%.1f)", label, det)
            continue

        result = CalibrationResult(
            True,
            source="keypoint",
            inlier_ratio=inlier_ratio,
            visible_keypoint_count=visible_count,
            reprojection_error=err,
            homography=homography.copy(),
        )
        candidates.append((label, result, homography))
        logger.debug(
            "Half-court %s: err=%.3f, det=%.1f, inliers=%d/%d",
            label,
            err,
            det,
            int(mask.sum()) if mask is not None else 0,
            len(mask) if mask is not None else 0,
        )

    if not candidates:
        return CalibrationResult(
            False,
            source="keypoint",
            visible_keypoint_count=visible_count,
            message="Both half-court homographies failed.",
        )
    if len(candidates) == 1:
        return _apply_selected_half(self, candidates[0], "only valid option", logger)
    if preferred_side in {"left", "right"}:
        preferred = next((item for item in candidates if item[0] == preferred_side), None)
        if preferred is not None:
            return _apply_selected_half(self, preferred, "manual override", logger)
    if self._locked_half_side in {"left", "right"}:
        locked = next((item for item in candidates if item[0] == self._locked_half_side), None)
        if locked is not None:
            return _apply_selected_half(self, locked, "locked side", logger)

    best = self._pick_half_by_inverse_rim(frame, candidates)
    if best is not None:
        return _apply_selected_half(self, best, "inverse rim", logger)
    best = self._score_half_candidates(frame, candidates)
    if best is not None:
        return _apply_selected_half(self, best, "geometric score", logger)

    candidates.sort(key=lambda item: item[1].reprojection_error or float("inf"))
    return _apply_selected_half(self, candidates[0], "lowest error fallback", logger)


def pick_half_by_inverse_rim(self, frame: np.ndarray, candidates, *, logger):
    scored: list[tuple[float, str, CalibrationResult, np.ndarray]] = []
    for label, result, homography in candidates:
        rim_score = self._score_inverse_rim_projection(frame, label, homography)
        if rim_score is None:
            continue
        score, image_pos = rim_score
        logger.debug(
            "Half-court %s inverse rim: img=(%.1f, %.1f), score=%.4f",
            label,
            image_pos[0],
            image_pos[1],
            score,
        )
        scored.append((score, label, result, homography))

    if len(scored) < 2:
        return None
    scored.sort(key=lambda item: item[0], reverse=True)
    if scored[0][0] - scored[1][0] < 0.02:
        return None
    return scored[0][1], scored[0][2], scored[0][3]


def score_inverse_rim_projection(
    self,
    frame: np.ndarray,
    label: str,
    homography: np.ndarray,
    *,
    full_court_keypoints: list[tuple[float, float]],
    cv2_module=cv2,
) -> tuple[float, tuple[float, float]] | None:
    rim_id = self._HALF_RIM_KEYPOINT_IDS[label]
    rim_court_x, rim_court_y = full_court_keypoints[rim_id]

    try:
        inv = np.linalg.inv(homography)
    except np.linalg.LinAlgError:
        return None

    rim_point = np.float32([[[rim_court_x, rim_court_y]]])
    rim_img = cv2_module.perspectiveTransform(rim_point, inv)[0, 0]
    if not np.isfinite(rim_img).all():
        return None

    x_img, y_img = float(rim_img[0]), float(rim_img[1])
    height, width = frame.shape[:2]
    margin_x = width * 0.15
    margin_y = height * 0.20
    if not (-margin_x <= x_img <= width + margin_x and -margin_y <= y_img <= height + margin_y):
        return None

    expected_edge_distance = x_img if label == "left" else (width - x_img)
    edge_score = 1.0 - min(max(expected_edge_distance, 0.0), float(width)) / max(float(width), 1.0)
    vertical_center = height / 2.0
    vertical_error = abs(y_img - vertical_center) / max(vertical_center, 1.0)
    vertical_score = max(0.0, 1.0 - vertical_error)
    return edge_score * 0.8 + vertical_score * 0.2, (x_img, y_img)


def score_half_candidates(frame: np.ndarray, candidates, *, cv2_module=cv2, logger):
    """Score candidates by simple geometric plausibility on the court plane."""
    height, width = frame.shape[:2]
    scored = []

    for label, result, homography in candidates:
        xs = np.linspace(width * 0.1, width * 0.9, 7)
        ys = np.linspace(height * 0.1, height * 0.9, 7)
        grid = np.float32([(x, y) for y in ys for x in xs]).reshape(-1, 1, 2)
        mapped = cv2_module.perspectiveTransform(grid, homography).reshape(-1, 2)

        valid_y = np.sum((mapped[:, 1] >= -1) & (mapped[:, 1] <= 16.24))
        y_ratio = valid_y / len(mapped)
        x_range = mapped[:, 0].max() - mapped[:, 0].min()
        range_score = 1.0 - abs(x_range - 14.0) / 14.0

        test_pts = np.float32([
            [[width * 0.25, height * 0.5]],
            [[width * 0.50, height * 0.5]],
            [[width * 0.75, height * 0.5]],
        ])
        mapped_test = cv2_module.perspectiveTransform(test_pts, homography).reshape(-1, 2)
        d1 = np.linalg.norm(mapped_test[1] - mapped_test[0])
        d2 = np.linalg.norm(mapped_test[2] - mapped_test[1])
        uniformity = min(d1, d2) / max(d1, d2) if min(d1, d2) > 0.01 else 0.0

        score = y_ratio * 0.3 + max(range_score, 0.0) * 0.3 + uniformity * 0.4
        scored.append((score, label, result, homography))
        logger.debug(
            "Half-court %s: y_valid=%.2f, x_range=%.1f, uniformity=%.2f, score=%.4f",
            label,
            y_ratio,
            x_range,
            uniformity,
            score,
        )

    scored.sort(key=lambda item: item[0], reverse=True)
    best_score = scored[0][0]
    second_score = scored[1][0] if len(scored) > 1 else 0.0
    if best_score > second_score * 1.1:
        return scored[0][1], scored[0][2], scored[0][3]
    return None


def _apply_selected_half(self, candidate, reason: str, logger) -> CalibrationResult:
    label, result, _ = candidate
    self._locked_half_side = label
    logger.info("Half-court disambiguation: using %s (%s)", label, reason)
    self.apply_calibration_result(result)
    return result