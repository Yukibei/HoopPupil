"""Skeleton visualization renderer for ST-GCN results.

Draws colored skeleton connections, keypoint dots, and action labels
on video frames or images.
"""

from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np

from app.pose.schemas import Keypoint


# Skeleton connections grouped by body part for color coding.
_CONNECTIONS: dict[str, list[tuple[str, str]]] = {
    "torso": [
        ("left_shoulder", "right_shoulder"),
        ("left_shoulder", "left_hip"),
        ("right_shoulder", "right_hip"),
        ("left_hip", "right_hip"),
    ],
    "left_arm": [
        ("left_shoulder", "left_elbow"),
        ("left_elbow", "left_wrist"),
    ],
    "right_arm": [
        ("right_shoulder", "right_elbow"),
        ("right_elbow", "right_wrist"),
    ],
    "left_leg": [
        ("left_hip", "left_knee"),
        ("left_knee", "left_ankle"),
    ],
    "right_leg": [
        ("right_hip", "right_knee"),
        ("right_knee", "right_ankle"),
    ],
}

# BGR colors per body part
_PART_COLORS: dict[str, tuple[int, int, int]] = {
    "torso": (0, 200, 0),       # green
    "left_arm": (0, 100, 255),  # orange-red
    "right_arm": (0, 100, 255),
    "left_leg": (255, 150, 0),  # blue
    "right_leg": (255, 150, 0),
}

_POINT_COLOR = (0, 255, 255)   # yellow for keypoints
_LABEL_BG = (0, 0, 0)          # black background for text
_MIN_CONFIDENCE = 0.3


@dataclass(frozen=True)
class STGCNResult:
    """Result from ST-GCN prediction."""
    action_type: str
    action_label: str
    confidence: float
    ntu_class_id: int
    ntu_class_name: str
    ntu_confidence: float
    top5_ntu: list[tuple[str, float]]
    method: str = "stgcn_ntu_pretrained"


def render_skeleton(
    frame: np.ndarray,
    keypoints: list[Keypoint],
    stgcn_result: STGCNResult | None = None,
    draw_points: bool = True,
    draw_connections: bool = True,
    draw_label: bool = True,
    point_radius: int = 4,
    line_thickness: int = 2,
) -> np.ndarray:
    """Draw skeleton overlay and action label on a frame.

    Args:
        frame: BGR image (H, W, 3).
        keypoints: MediaPipe 17 keypoints with normalized (0-1) coords.
        stgcn_result: optional ST-GCN prediction to display.
        draw_points: whether to draw keypoint circles.
        draw_connections: whether to draw bone connections.
        draw_label: whether to draw action classification label.

    Returns:
        Annotated BGR image (copy of input).
    """
    canvas = frame.copy()
    h, w = canvas.shape[:2]
    kp_map = {kp.name: kp for kp in keypoints}

    def _px(kp: Keypoint) -> tuple[int, int]:
        return int(kp.x * w), int(kp.y * h)

    # Draw connections
    if draw_connections:
        for part_name, connections in _CONNECTIONS.items():
            color = _PART_COLORS.get(part_name, (200, 200, 200))
            for name_a, name_b in connections:
                a, b = kp_map.get(name_a), kp_map.get(name_b)
                if (
                    a is None or b is None
                    or a.confidence < _MIN_CONFIDENCE
                    or b.confidence < _MIN_CONFIDENCE
                ):
                    continue
                cv2.line(canvas, _px(a), _px(b), color, line_thickness, cv2.LINE_AA)

    # Draw keypoints
    if draw_points:
        for kp in keypoints:
            if kp.confidence < _MIN_CONFIDENCE:
                continue
            cv2.circle(canvas, _px(kp), point_radius, _POINT_COLOR, -1, cv2.LINE_AA)

    # Draw action label
    if draw_label and stgcn_result is not None:
        label = f"[ST-GCN] {stgcn_result.action_label} ({stgcn_result.confidence:.0%})"
        font = cv2.FONT_HERSHEY_SIMPLEX
        scale, thickness = 0.6, 2
        (tw, th), _ = cv2.getTextSize(label, font, scale, thickness)
        x, y = w - tw - 12, 30
        cv2.rectangle(canvas, (x - 4, y - th - 4), (x + tw + 4, y + 4), _LABEL_BG, -1)
        cv2.putText(canvas, label, (x, y), font, scale, (0, 255, 255), thickness, cv2.LINE_AA)

    return canvas


def render_skeleton_comparison(
    frame: np.ndarray,
    keypoints: list[Keypoint],
    rule_action: str,
    rule_score: float,
    stgcn_result: STGCNResult,
) -> np.ndarray:
    """Draw skeleton with both rule-engine and ST-GCN labels for comparison."""
    canvas = render_skeleton(frame, keypoints, stgcn_result, draw_label=False)
    h, w = canvas.shape[:2]
    font = cv2.FONT_HERSHEY_SIMPLEX

    # Rule engine label (top-left)
    rule_label = f"[Rule] {rule_action} ({rule_score:.0f})"
    cv2.rectangle(canvas, (8, 8), (8 + 220, 36), _LABEL_BG, -1)
    cv2.putText(canvas, rule_label, (12, 30), font, 0.55, (0, 255, 0), 2, cv2.LINE_AA)

    # ST-GCN label (top-right)
    stgcn_label = f"[ST-GCN] {stgcn_result.action_label} ({stgcn_result.confidence:.0%})"
    (tw, _), _ = cv2.getTextSize(stgcn_label, font, 0.55, 2)
    cv2.rectangle(canvas, (w - tw - 16, 8), (w - 4, 36), _LABEL_BG, -1)
    cv2.putText(canvas, stgcn_label, (w - tw - 12, 30), font, 0.55, (0, 255, 255), 2, cv2.LINE_AA)

    return canvas
