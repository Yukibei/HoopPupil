"""Standard basketball shooting templates for DTW comparison.

Each template stores the expected joint-angle curve for a canonical
shooting motion.  Angles are in degrees.  The ``key_frames_ratio``
array marks the normalized time (0-1) of each biomechanical phase.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class ShootingTemplate:
    name: str
    description: str
    stages: list[str]
    key_frames_ratio: list[float]
    joint_curves: dict[str, list[float]]
    angle_tolerances: dict[str, float]


TEMPLATES: dict[str, ShootingTemplate] = {
    "standard_jump_shot": ShootingTemplate(
        name="standard_jump_shot",
        description="Standard Jump Shot",
        stages=["Preparation", "Load", "Jump", "Release", "Follow-through"],
        key_frames_ratio=[0.0, 0.2, 0.4, 0.6, 1.0],
        joint_curves={
            "right_elbow": [95, 85, 70, 125, 170],
            "right_shoulder": [25, 45, 80, 140, 155],
            "right_knee": [135, 100, 170, 170, 160],
            "left_knee": [135, 105, 165, 165, 158],
        },
        angle_tolerances={
            "right_elbow": 15,
            "right_shoulder": 20,
            "right_knee": 15,
            "left_knee": 18,
        },
    ),
    "standard_free_throw": ShootingTemplate(
        name="standard_free_throw",
        description="Standard Free Throw",
        stages=["Set", "Dip", "Extend", "Release", "Hold"],
        key_frames_ratio=[0.0, 0.25, 0.5, 0.7, 1.0],
        joint_curves={
            "right_elbow": [90, 80, 95, 145, 168],
            "right_shoulder": [30, 40, 70, 130, 150],
            "right_knee": [140, 110, 150, 165, 160],
        },
        angle_tolerances={
            "right_elbow": 12,
            "right_shoulder": 18,
            "right_knee": 15,
        },
    ),
    "standard_three_pointer": ShootingTemplate(
        name="standard_three_pointer",
        description="Standard Three-Pointer",
        stages=["Catch-and-set", "Deep-load", "Explosive-jump", "High-release", "Full-extension"],
        key_frames_ratio=[0.0, 0.18, 0.38, 0.58, 1.0],
        joint_curves={
            "right_elbow": [92, 80, 65, 130, 172],
            "right_shoulder": [28, 50, 90, 148, 160],
            "right_knee": [130, 90, 175, 175, 158],
        },
        angle_tolerances={
            "right_elbow": 15,
            "right_shoulder": 22,
            "right_knee": 18,
        },
    ),
}


def get_template(name: str) -> ShootingTemplate | None:
    return TEMPLATES.get(name)


def list_templates() -> list[str]:
    return list(TEMPLATES.keys())
