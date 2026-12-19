from __future__ import annotations

from dataclasses import replace

import cv2
import numpy as np

from app.court.calibration.models import CalibrationResult


def calibrate_from_lines(
    self,
    frame: np.ndarray,
    court_type: str = "indoor",
    *,
    cv2_module=cv2,
    line_intersection_fn,
    select_diverse_points_fn,
    order_corners_fn,
    bottom_first_corners_fn,
    full_court_corners_fn,
) -> CalibrationResult:
    hsv = cv2_module.cvtColor(frame, cv2_module.COLOR_BGR2HSV)
    if court_type == "indoor":
        lower, upper = np.array([8, 20, 70]), np.array([35, 190, 255])
    else:
        lower, upper = np.array([80, 15, 50]), np.array([140, 170, 220])

    mask = cv2_module.inRange(hsv, lower, upper)
    edges = cv2_module.Canny(mask, 50, 150)
    lines = cv2_module.HoughLinesP(
        edges,
        1,
        np.pi / 180,
        threshold=100,
        minLineLength=100,
        maxLineGap=30,
    )
    if lines is None or len(lines) < 4:
        return CalibrationResult(False, source="line", message="Line calibration found too few lines.")

    horizontals: list[np.ndarray] = []
    verticals: list[np.ndarray] = []
    for line in lines[:, 0]:
        x1, y1, x2, y2 = line
        angle = abs(np.degrees(np.arctan2(y2 - y1, x2 - x1)))
        if angle < 30 or angle > 150:
            horizontals.append(line)
        elif 60 < angle < 120:
            verticals.append(line)

    intersections: list[tuple[float, float]] = []
    for h_line in horizontals[:6]:
        for v_line in verticals[:6]:
            point = line_intersection_fn(h_line, v_line)
            if point is not None:
                intersections.append(point)
    if len(intersections) < 4:
        return CalibrationResult(False, source="line", message="Line calibration found too few intersections.")

    selected = select_diverse_points_fn(intersections, count=4)
    if len(selected) < 4:
        return CalibrationResult(False, source="line", message="Line calibration found too few corner candidates.")

    image_corners = bottom_first_corners_fn(order_corners_fn(selected))
    result = self.calibrate_manual(image_corners, full_court_corners_fn(), source="line")
    if not result.success:
        return CalibrationResult(False, source="line", message=f"Line calibration failed: {result.message}")
    if result.reprojection_error is not None and result.reprojection_error > 50.0:
        return CalibrationResult(
            False,
            source="line",
            message=f"Line calibration rejected: reprojection error {result.reprojection_error:.1f} > 50.",
        )
    return replace(result, message="Line calibration succeeded.")
