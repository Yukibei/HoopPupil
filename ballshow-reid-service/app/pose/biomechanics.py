"""BiomechanicsAnalyzer -- 3D biomechanics analysis for basketball poses.

Computes real 3D joint angles, velocity, acceleration and dynamics curves
from MediaPipe world_landmarks.  Designed to upgrade the existing 2D-only
analysis in ``stage_analyzer`` and ``safety_checker``.

Time complexity:  O(J) per frame for angles, O(T*J) for sequences.
Space complexity: O(T*J) for dynamics curves.
"""

from __future__ import annotations

import math
import logging
from dataclasses import dataclass, field
from typing import Sequence

from app.pose.schemas import Keypoint3D

logger = logging.getLogger(__name__)

# Eight key basketball joint definitions:
#   (point_a, vertex, point_c) -- vertex is the joint center.
JOINT_DEFINITIONS: dict[str, tuple[str, str, str]] = {
    "left_elbow": ("left_shoulder", "left_elbow", "left_wrist"),
    "right_elbow": ("right_shoulder", "right_elbow", "right_wrist"),
    "left_shoulder": ("left_elbow", "left_shoulder", "left_hip"),
    "right_shoulder": ("right_elbow", "right_shoulder", "right_hip"),
    "left_knee": ("left_hip", "left_knee", "left_ankle"),
    "right_knee": ("right_hip", "right_knee", "right_ankle"),
    "left_hip": ("left_shoulder", "left_hip", "left_knee"),
    "right_hip": ("right_shoulder", "right_hip", "right_knee"),
}

# Minimum keypoint confidence to consider the point valid.
_MIN_CONFIDENCE = 0.3


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class DynamicsCurve:
    """Joint angle dynamics over a sequence of frames."""
    joint_angles: dict[str, list[float]]   # joint_name -> angle per frame
    timestamps: list[float]                 # seconds
    fps: float
    total_frames: int


@dataclass(frozen=True)
class VelocityProfile:
    """Per-keypoint velocity and acceleration over time."""
    velocities: dict[str, list[float]]       # joint_name -> m/s per frame gap
    accelerations: dict[str, list[float]]    # joint_name -> m/s^2 per frame gap
    peak_velocity_joint: str
    peak_velocity_value: float               # m/s
    peak_acceleration_joint: str
    peak_acceleration_value: float           # m/s^2


# ---------------------------------------------------------------------------
# Core class
# ---------------------------------------------------------------------------

class BiomechanicsAnalyzer:
    """3D biomechanics analysis using MediaPipe world landmarks.

    Provides:
    * Real 3D joint angles (view-independent).
    * Velocity / acceleration profiles for keypoint sequences.
    * Dynamics curves (angle-over-time) for DTW comparison.
    """

    def __init__(self, fps: float = 30.0) -> None:
        self._fps = fps

    # ---- 3D angle computation ----------------------------------------

    @staticmethod
    def angle_3d(a: Keypoint3D, b: Keypoint3D, c: Keypoint3D) -> float:
        """Compute the 3D angle at vertex *b* formed by points *a-b-c*.

        Uses the vector dot-product formula.  Returns degrees in [0, 180].
        """
        v1 = (a.x - b.x, a.y - b.y, a.z - b.z)
        v2 = (c.x - b.x, c.y - b.y, c.z - b.z)
        dot = v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]
        mag1 = math.sqrt(v1[0] ** 2 + v1[1] ** 2 + v1[2] ** 2)
        mag2 = math.sqrt(v2[0] ** 2 + v2[1] ** 2 + v2[2] ** 2)
        if mag1 < 1e-8 or mag2 < 1e-8:
            return 0.0
        cos_val = max(-1.0, min(1.0, dot / (mag1 * mag2)))
        return math.degrees(math.acos(cos_val))

    def compute_all_joint_angles(
        self, keypoints_3d: list[Keypoint3D],
    ) -> dict[str, float]:
        """Compute all 8 key joint angles in 3D.

        Falls back to 0.0 when required keypoints are missing or low-confidence.
        """
        kp_map = {kp.name: kp for kp in keypoints_3d}
        angles: dict[str, float] = {}
        for joint_name, (a_name, b_name, c_name) in JOINT_DEFINITIONS.items():
            a, b, c = kp_map.get(a_name), kp_map.get(b_name), kp_map.get(c_name)
            if (
                a is None or b is None or c is None
                or a.confidence < _MIN_CONFIDENCE
                or b.confidence < _MIN_CONFIDENCE
                or c.confidence < _MIN_CONFIDENCE
            ):
                continue
            # Skip if z is all zero (pure 2D fallback from analyze_3d)
            if a.z == 0.0 and b.z == 0.0 and c.z == 0.0:
                # Use 2D angle as fallback
                angles[joint_name] = self._angle_2d(a, b, c)
            else:
                angles[joint_name] = self.angle_3d(a, b, c)
        return angles

    # ---- Velocity / Acceleration -----------------------------------------

    def compute_velocity_profile(
        self,
        keypoints_seq: Sequence[list[Keypoint3D]],
        target_joints: list[str] | None = None,
        fps: float | None = None,
    ) -> VelocityProfile:
        """Compute velocity and acceleration for keypoint sequences.

        Args:
            keypoints_seq: list of frames, each frame is a list of Keypoint3D.
            target_joints: if provided, only compute for these keypoint names.
                           Defaults to wrists, ankles, and nose.
            fps: override instance fps (useful for per-request concurrency safety).
        """
        effective_fps = fps if fps is not None else self._fps

        if target_joints is None:
            target_joints = [
                "left_wrist", "right_wrist",
                "left_ankle", "right_ankle",
                "nose",
            ]

        velocities: dict[str, list[float]] = {j: [] for j in target_joints}
        accelerations: dict[str, list[float]] = {j: [] for j in target_joints}

        frames_maps = [
            {kp.name: kp for kp in frame} for frame in keypoints_seq
        ]

        # Velocity: distance between consecutive frames * fps
        for i in range(1, len(frames_maps)):
            prev, curr = frames_maps[i - 1], frames_maps[i]
            for joint in target_joints:
                p, c = prev.get(joint), curr.get(joint)
                if p is None or c is None:
                    velocities[joint].append(0.0)
                    continue
                dist = math.sqrt(
                    (c.x - p.x) ** 2 + (c.y - p.y) ** 2 + (c.z - p.z) ** 2
                )
                velocities[joint].append(dist * effective_fps)

        # Acceleration: velocity difference * fps
        for joint in target_joints:
            vel = velocities[joint]
            for i in range(1, len(vel)):
                accelerations[joint].append(abs(vel[i] - vel[i - 1]) * effective_fps)

        # Peak values
        peak_v_joint, peak_v_val = "", 0.0
        peak_a_joint, peak_a_val = "", 0.0
        for joint in target_joints:
            if velocities[joint]:
                v_max = max(velocities[joint])
                if v_max > peak_v_val:
                    peak_v_val, peak_v_joint = v_max, joint
            if accelerations[joint]:
                a_max = max(accelerations[joint])
                if a_max > peak_a_val:
                    peak_a_val, peak_a_joint = a_max, joint

        return VelocityProfile(
            velocities=velocities,
            accelerations=accelerations,
            peak_velocity_joint=peak_v_joint,
            peak_velocity_value=round(peak_v_val, 3),
            peak_acceleration_joint=peak_a_joint,
            peak_acceleration_value=round(peak_a_val, 3),
        )

    # ---- Dynamics curve --------------------------------------------------

    def generate_dynamics_curve(
        self,
        keypoints_seq: Sequence[list[Keypoint3D]],
        target_joints: list[str] | None = None,
        fps: float | None = None,
    ) -> DynamicsCurve:
        """Generate joint angle dynamics over a frame sequence.

        Args:
            keypoints_seq: list of frames.
            target_joints: joint names from JOINT_DEFINITIONS to track.
                           Defaults to right_elbow, right_knee, right_shoulder.
            fps: override instance fps (useful for per-request concurrency safety).
        """
        effective_fps = fps if fps is not None else self._fps

        if target_joints is None:
            target_joints = ["right_elbow", "right_knee", "right_shoulder"]

        joint_angles: dict[str, list[float]] = {j: [] for j in target_joints}
        timestamps: list[float] = []

        for frame_idx, frame_kps in enumerate(keypoints_seq):
            angles = self.compute_all_joint_angles(frame_kps)
            for joint in target_joints:
                joint_angles[joint].append(angles.get(joint, 0.0))
            timestamps.append(frame_idx / effective_fps)

        return DynamicsCurve(
            joint_angles=joint_angles,
            timestamps=timestamps,
            fps=effective_fps,
            total_frames=len(keypoints_seq),
        )

    # ---- Internal helpers ------------------------------------------------

    @staticmethod
    def _angle_2d(a: Keypoint3D, b: Keypoint3D, c: Keypoint3D) -> float:
        """2D angle fallback when z coordinates are unavailable."""
        v1 = (a.x - b.x, a.y - b.y)
        v2 = (c.x - b.x, c.y - b.y)
        dot = v1[0] * v2[0] + v1[1] * v2[1]
        mag1 = math.sqrt(v1[0] ** 2 + v1[1] ** 2)
        mag2 = math.sqrt(v2[0] ** 2 + v2[1] ** 2)
        if mag1 < 1e-8 or mag2 < 1e-8:
            return 0.0
        cos_val = max(-1.0, min(1.0, dot / (mag1 * mag2)))
        return math.degrees(math.acos(cos_val))
