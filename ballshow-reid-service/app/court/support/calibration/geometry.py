from __future__ import annotations

import cv2
import numpy as np

from app.court.rendering.court_template import COURT_LENGTH, COURT_WIDTH, FULL_COURT_LENGTH, FULL_COURT_WIDTH


def court_corners() -> list[tuple[float, float]]:
    """Half-court corners (legacy). Prefer full_court_corners()."""
    return [
        (0.0, 0.0),
        (COURT_WIDTH, 0.0),
        (COURT_WIDTH, COURT_LENGTH),
        (0.0, COURT_LENGTH),
    ]


def full_court_corners() -> list[tuple[float, float]]:
    """Full-court corners in meters: (0,0)=left-bottom, (L,W)=right-top."""
    return [
        (0.0, 0.0),
        (FULL_COURT_LENGTH, 0.0),
        (FULL_COURT_LENGTH, FULL_COURT_WIDTH),
        (0.0, FULL_COURT_WIDTH),
    ]


def bottom_first_corners(ordered_points: list[tuple[float, float]]) -> list[tuple[float, float]]:
    top_left, top_right, bottom_right, bottom_left = ordered_points
    return [bottom_left, bottom_right, top_right, top_left]


def is_corner_span_valid(points: list[tuple[float, float]]) -> bool:
    pts = np.array(points, dtype=np.float32)
    span_x = float(pts[:, 0].max() - pts[:, 0].min())
    span_y = float(pts[:, 1].max() - pts[:, 1].min())
    return span_x >= 40.0 and span_y >= 40.0


def unique_points(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
    deduped: list[tuple[float, float]] = []
    seen: set[tuple[int, int]] = set()
    for x, y in points:
        key = (int(round(x)), int(round(y)))
        if key in seen:
            continue
        seen.add(key)
        deduped.append((x, y))
    return deduped


def line_intersection(line1: np.ndarray, line2: np.ndarray) -> tuple[float, float] | None:
    x1, y1, x2, y2 = line1
    x3, y3, x4, y4 = line2
    denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
    if abs(denom) < 1e-6:
        return None
    px = ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / denom
    py = ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / denom
    return float(px), float(py)


def select_diverse_points(points: list[tuple[float, float]], count: int) -> list[tuple[float, float]]:
    selected = [points[0]]
    candidates = points[1:]
    while len(selected) < count and candidates:
        next_idx = max(
            range(len(candidates)),
            key=lambda idx: min(np.hypot(candidates[idx][0] - sx, candidates[idx][1] - sy) for sx, sy in selected),
        )
        selected.append(candidates.pop(next_idx))
    return selected


def order_corners(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
    pts = np.array(points, dtype=np.float32)
    sums = pts.sum(axis=1)
    diffs = np.diff(pts, axis=1).reshape(-1)
    top_left = tuple(pts[np.argmin(sums)])
    bottom_right = tuple(pts[np.argmax(sums)])
    top_right = tuple(pts[np.argmin(diffs)])
    bottom_left = tuple(pts[np.argmax(diffs)])
    return [top_left, top_right, bottom_right, bottom_left]


def compute_reprojection_error(
    src: np.ndarray,
    dst: np.ndarray,
    homography: np.ndarray,
    mask: np.ndarray | None,
) -> float:
    projected = cv2.perspectiveTransform(src.reshape(-1, 1, 2), homography).reshape(-1, 2)
    errors = np.linalg.norm(projected - dst, axis=1)
    if mask is not None and len(mask):
        valid = mask.reshape(-1).astype(bool)
        if valid.any():
            errors = errors[valid]
    return float(errors.mean()) if len(errors) else 0.0

