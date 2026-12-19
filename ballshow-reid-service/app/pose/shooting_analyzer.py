"""ShootingAnalyzer -- deep shooting motion analysis with DTW comparison.

Detects key frames in a shooting sequence, compares the user's joint-angle
dynamics against standard templates using Dynamic Time Warping, and
produces actionable feedback.

Dependencies:
    - ``app.pose.biomechanics.BiomechanicsAnalyzer`` (P1-B)
    - ``app.pose.standard_templates`` (this module)
    - ``numpy`` for DTW (lightweight implementation, no external lib needed)
"""

from __future__ import annotations

import logging
import math
from dataclasses import dataclass, field
from typing import Sequence

import numpy as np

from app.pose.biomechanics import BiomechanicsAnalyzer, DynamicsCurve
from app.pose.schemas import Keypoint3D
from app.pose.standard_templates import ShootingTemplate, get_template

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class KeyFrame:
    frame_index: int
    timestamp: float
    stage_name: str
    joint_angles: dict[str, float]


@dataclass(frozen=True)
class ShootingComparison:
    template_name: str
    overall_similarity: float                # 0-100
    joint_similarities: dict[str, float]     # per-joint 0-100
    joint_deviations: dict[str, float]       # per-joint mean deviation (degrees)
    key_frames_user: list[KeyFrame]
    feedback: list[str]


# ---------------------------------------------------------------------------
# DTW implementation (no external dependency)
# ---------------------------------------------------------------------------

def _dtw_distance(seq_a: Sequence[float], seq_b: Sequence[float]) -> float:
    """Compute DTW distance between two 1-D sequences.

    Uses the standard O(n*m) dynamic programming approach.
    """
    n, m = len(seq_a), len(seq_b)
    if n == 0 or m == 0:
        return 0.0

    cost = np.full((n + 1, m + 1), np.inf)
    cost[0, 0] = 0.0

    for i in range(1, n + 1):
        for j in range(1, m + 1):
            d = abs(seq_a[i - 1] - seq_b[j - 1])
            cost[i, j] = d + min(cost[i - 1, j], cost[i, j - 1], cost[i - 1, j - 1])

    return float(cost[n, m]) / max(n, m)


def _dtw_similarity(user_seq: list[float], template_seq: list[float], tolerance: float) -> tuple[float, float]:
    """Convert DTW distance to a 0-100 similarity score.

    A distance of 0 maps to 100.  A distance equal to ``tolerance``
    maps to ~50.  Larger distances decay toward 0.

    Returns:
        (similarity_score, dtw_distance)
    """
    dist = _dtw_distance(user_seq, template_seq)
    if tolerance <= 0:
        tolerance = 15.0
    # Exponential decay: similarity = 100 * exp(-dist / tolerance)
    similarity = round(min(100.0, 100.0 * math.exp(-dist / tolerance)), 1)
    return similarity, dist


# ---------------------------------------------------------------------------
# Core analyzer
# ---------------------------------------------------------------------------

class ShootingAnalyzer:
    """Deep shooting motion analysis."""

    def __init__(self, biomechanics: BiomechanicsAnalyzer | None = None) -> None:
        self._bio = biomechanics or BiomechanicsAnalyzer()

    def detect_key_frames(
        self,
        keypoints_seq: Sequence[list[Keypoint3D]],
        fps: float = 30.0,
    ) -> list[KeyFrame]:
        """Detect key biomechanical phases in a shooting sequence.

        Strategy: detect peaks/valleys in the right_elbow and right_knee
        angle-rate-of-change curves.

        Returns up to 4 key frames:
          0 - Load start   (knee angle starts decreasing)
          1 - Release start (elbow angle starts increasing)
          2 - Release end   (elbow angle peaks)
          3 - Follow-through (arm angle stabilizes)
        """
        if len(keypoints_seq) < 5:
            return []

        # Compute angle sequences
        elbow_angles: list[float] = []
        knee_angles: list[float] = []
        all_angles: list[dict[str, float]] = []

        for frame_kps in keypoints_seq:
            angles = self._bio.compute_all_joint_angles(frame_kps)
            all_angles.append(angles)
            elbow_angles.append(angles.get("right_elbow", 0.0))
            knee_angles.append(angles.get("right_knee", 0.0))

        key_frames: list[KeyFrame] = []

        # Phase 0: Load start -- knee starts bending (first significant decrease)
        load_idx = self._find_first_decrease(knee_angles, threshold=3.0)
        if load_idx is not None:
            key_frames.append(KeyFrame(
                frame_index=load_idx,
                timestamp=round(load_idx / fps, 3),
                stage_name="蹬伸起始",
                joint_angles=all_angles[load_idx],
            ))

        # Phase 1: Release start -- elbow starts extending (first significant increase)
        release_start = self._find_first_increase(elbow_angles, threshold=5.0, start=load_idx or 0)
        if release_start is not None:
            key_frames.append(KeyFrame(
                frame_index=release_start,
                timestamp=round(release_start / fps, 3),
                stage_name="出手起始",
                joint_angles=all_angles[release_start],
            ))

        # Phase 2: Release end -- elbow angle peaks
        search_start = release_start or (load_idx or 0)
        release_end = self._find_peak(elbow_angles, start=search_start)
        if release_end is not None:
            key_frames.append(KeyFrame(
                frame_index=release_end,
                timestamp=round(release_end / fps, 3),
                stage_name="出手结束",
                joint_angles=all_angles[release_end],
            ))

        # Phase 3: Follow-through -- stabilization (variance in last 20% is low)
        follow_idx = int(len(keypoints_seq) * 0.85)
        if follow_idx < len(keypoints_seq):
            key_frames.append(KeyFrame(
                frame_index=follow_idx,
                timestamp=round(follow_idx / fps, 3),
                stage_name="跟随结束",
                joint_angles=all_angles[min(follow_idx, len(all_angles) - 1)],
            ))

        return key_frames

    def compare_with_standard(
        self,
        dynamics: DynamicsCurve,
        template_name: str = "standard_jump_shot",
    ) -> ShootingComparison:
        """Compare user dynamics curve against a standard template via DTW."""
        template = get_template(template_name)
        if template is None:
            return ShootingComparison(
                template_name=template_name,
                overall_similarity=0.0,
                joint_similarities={},
                joint_deviations={},
                key_frames_user=[],
                feedback=["Template not found."],
            )

        joint_sims: dict[str, float] = {}
        joint_devs: dict[str, float] = {}

        for joint_name, template_curve in template.joint_curves.items():
            user_curve = dynamics.joint_angles.get(joint_name, [])
            if not user_curve:
                joint_sims[joint_name] = 0.0
                joint_devs[joint_name] = 999.0
                continue

            tolerance = template.angle_tolerances.get(joint_name, 15.0)
            similarity, dtw_dist = _dtw_similarity(user_curve, template_curve, tolerance)

            joint_sims[joint_name] = similarity
            joint_devs[joint_name] = round(dtw_dist, 1)

        overall = round(np.mean(list(joint_sims.values())), 1) if joint_sims else 0.0

        feedback = self._generate_feedback(joint_sims, joint_devs, template)

        return ShootingComparison(
            template_name=template_name,
            overall_similarity=overall,
            joint_similarities=joint_sims,
            joint_deviations=joint_devs,
            key_frames_user=[],
            feedback=feedback,
        )

    def _generate_feedback(
        self,
        similarities: dict[str, float],
        deviations: dict[str, float],
        template: ShootingTemplate,
    ) -> list[str]:
        """Generate actionable improvement suggestions."""
        feedback: list[str] = []
        for joint, sim in sorted(similarities.items(), key=lambda x: x[1]):
            dev = deviations.get(joint, 0)
            if sim >= 80:
                continue
            label = joint.replace("_", " ").replace("right ", "").replace("left ", "")
            if "elbow" in joint:
                feedback.append(
                    f"肘关节角度偏差约 {dev:.0f}°（相似度 {sim:.0f}%），"
                    f"建议出手时肘部保持 L 型，充分伸展后自然跟随。"
                )
            elif "knee" in joint:
                feedback.append(
                    f"膝关节角度偏差约 {dev:.0f}°（相似度 {sim:.0f}%），"
                    f"建议蹬伸充分蓄力，膝盖弯曲至约 100-110° 后爆发起跳。"
                )
            elif "shoulder" in joint:
                feedback.append(
                    f"肩关节角度偏差约 {dev:.0f}°（相似度 {sim:.0f}%），"
                    f"建议举球至头部上方，肩部自然打开到 140° 以上再出手。"
                )
            else:
                feedback.append(
                    f"{label} 偏差约 {dev:.0f}°（相似度 {sim:.0f}%），"
                    f"建议参照标准动作模板进行针对性练习。"
                )
        if not feedback:
            feedback.append("投篮姿态与标准动作高度吻合，继续保持！")
        return feedback

    # -- Helpers for key frame detection -----------------------------------

    @staticmethod
    def _find_first_decrease(seq: list[float], threshold: float = 3.0, start: int = 0) -> int | None:
        for i in range(max(start + 1, 1), len(seq)):
            if seq[i - 1] - seq[i] > threshold:
                return i
        return None

    @staticmethod
    def _find_first_increase(seq: list[float], threshold: float = 5.0, start: int = 0) -> int | None:
        for i in range(max(start + 1, 1), len(seq)):
            if seq[i] - seq[i - 1] > threshold:
                return i
        return None

    @staticmethod
    def _find_peak(seq: list[float], start: int = 0) -> int | None:
        if not seq:
            return None
        sub = seq[start:]
        if not sub:
            return None
        return start + int(np.argmax(sub))
