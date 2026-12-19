from __future__ import annotations

from dataclasses import dataclass, field

from app.pose.schemas import Keypoint


@dataclass(frozen=True)
class PoseSampleFrame:
    """Sampled pose frame for temporal video analysis."""

    frame_index: int
    timestamp_sec: float
    keypoints: list[Keypoint]


@dataclass(frozen=True)
class JointActionCandidate:
    """Candidate action after pose and detector fusion."""

    action_type: str
    action_label: str
    score: float
    source: str
    reasons: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class DetectorCue:
    """Detector cue enriched with optional spatial coordinates."""

    frame_index: int
    timestamp_sec: float
    ball_visible: bool
    rim_visible: bool
    release_score: float
    rim_score: float
    control_score: float
    dunk_score: float
    pass_score: float
    ball_x: float | None = None
    ball_y: float | None = None
    rim_x: float | None = None
    rim_y: float | None = None
    rim_width: float | None = None
    rim_height: float | None = None


@dataclass(frozen=True)
class JointEvidence:
    """Explainable evidence summary for the final joint decision."""

    detector_enabled: bool
    pose_action: str
    pose_score: float
    final_action: str
    final_label: str
    ball_visible_ratio: float
    rim_visible_ratio: float
    release_ratio: float
    rim_approach_ratio: float
    finish_ratio: float
    confidence_level: str = "low"
    is_uncertain: bool = False
    uncertain_reason: str = ""
    top_gap: float = 0.0
    primary_evidence: list[str] = field(default_factory=list)
    missing_evidence: list[str] = field(default_factory=list)
    secondary_candidate: JointActionCandidate | None = None
    summary: str = ""
    key_notes: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class TimelineCue:
    """Compact cue used by the timeline heatmap view."""

    frame_index: int
    timestamp_sec: float
    pose_energy: float
    release_score: float
    rim_score: float
    control_score: float
    dominant_quadrant: str
    phase: str
    ball_visible: bool
    rim_visible: bool


@dataclass(frozen=True)
class BodyHeatmap:
    """Body movement heatmap."""

    rows: int
    cols: int
    grid: list[list[float]]
    peak_region: list[int]
    peak_label: str


@dataclass(frozen=True)
class QuadrantIntensity:
    """Quadrant intensity breakdown."""

    upper_left: float
    upper_right: float
    lower_left: float
    lower_right: float
    dominant: str


@dataclass(frozen=True)
class JointHeatmapOverview:
    """Combined motion heatmap payload."""

    layout: str
    body_heatmap: BodyHeatmap
    quadrant_intensity: QuadrantIntensity
    timeline: list[TimelineCue]
    avg_speed: float
    max_speed: float
    total_frames: int
    note: str


@dataclass(frozen=True)
class TrajectoryCurvatureFeature:
    available: bool
    confidence: float
    score: float
    level: str
    samples: int
    peak_frame_index: int
    summary: str
    reason: str = ""


@dataclass(frozen=True)
class RimDistanceSample:
    frame_index: int
    timestamp_sec: float
    distance: float
    visible: bool


@dataclass(frozen=True)
class RimDistanceSeriesFeature:
    available: bool
    confidence: float
    trend: str
    min_distance: float
    approach_ratio: float
    samples: list[RimDistanceSample]
    summary: str
    reason: str = ""


@dataclass(frozen=True)
class LandingDirectionFeature:
    available: bool
    confidence: float
    direction: str
    horizontal_offset: float
    vertical_offset: float
    zone: str
    summary: str
    reason: str = ""


@dataclass(frozen=True)
class AdvancedFeatures:
    trajectory_curvature: TrajectoryCurvatureFeature
    rim_distance_series: RimDistanceSeriesFeature
    landing_direction: LandingDirectionFeature


@dataclass(frozen=True)
class JointContextResult:
    """Output of the pose plus detector fusion stage."""

    final_action_type: str
    final_action_label: str
    action_candidates: list[JointActionCandidate]
    joint_evidence: JointEvidence
    heatmap_overview: JointHeatmapOverview
    advanced_features: AdvancedFeatures
