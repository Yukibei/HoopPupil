from __future__ import annotations
from typing import Literal
from pydantic import BaseModel, Field
CalibrationSource = Literal["manual", "keypoint", "line", "linear_fallback"]

class CalibrationRequest(BaseModel):
    image_points: list[tuple[float, float]] = Field(..., min_length=4)
    court_points: list[tuple[float, float]] = Field(..., min_length=4)

class CalibrationResponse(BaseModel):
    success: bool
    source: CalibrationSource | None = None
    inlier_ratio: float = 0.0
    visible_keypoint_count: int = 0
    reprojection_error: float | None = None
    message: str = ""

class ShotPoint(BaseModel):
    x: float
    y: float
    made: bool | None = None

class HeatmapRequest(BaseModel):
    shots: list[ShotPoint] = Field(..., min_length=1)
    chart_type: Literal["kde", "zone"] = "kde"
    bandwidth: float = Field(default=0.18, gt=0.0)

class TrajectoryPoint(BaseModel):
    x: float
    y: float
    t: float | None = None

class TrajectoryRequest(BaseModel):
    trajectories: dict[str, list[TrajectoryPoint]]
    time_color: bool = True

class AnalyzeVideoStats(BaseModel):
    total_frames: int
    processed_frames: int
    player_count: int
    shot_count: int
    made_count: int
    shotmap_count: int = 0
    annotation_driven: bool = False
    two_point_count: int = 0
    three_point_count: int = 0
    free_throw_count: int = 0
    has_basketball_detection: bool
    calibration_mode: str
    calibration_source: CalibrationSource | None = None
    calibration_fallback: bool = False
    visible_keypoint_count: int = 0
    inlier_ratio: float = 0.0
    reprojection_error: float | None = None
    calibration_frame_idx: int | None = None
    calibration_time_sec: float | None = None

class AnalyzeVideoShot(BaseModel):
    time_sec: float
    release_frame_idx: int | None = None
    track_id: int | None = None
    level: str
    trigger: str
    confidence: float
    court_x: float | None = None
    court_y: float | None = None
    made: bool = False
    shot_type: str | None = None
    source: str | None = None
    include_in_shotmap: bool = True
    notes: str = ""

class AnalyzeVideoResponse(BaseModel):
    trajectory_url: str | None = None
    heatmap_url: str | None = None
    zone_chart_url: str | None = None
    stats: AnalyzeVideoStats
    shots: list[AnalyzeVideoShot] = Field(default_factory=list)

class AnalyzeVideoV2Stats(BaseModel):
    total_frames: int
    processed_frames: int
    player_count: int
    goal_count: int
    calibration_success_rate: float
    team_a_players: int
    team_b_players: int
    processing_fps: float
    unique_player_count: int = 0
    peak_referee_count: int = 0
    peak_active_tracks: int = 0
    peak_player_detections: int = 0
    peak_referee_detections: int = 0

class AnalyzeVideoV2Response(BaseModel):
    request_id: str
    video_url: str
    movement_video_url: str | None = None
    movement_map_url: str | None = None
    trajectory_url: str | None = None
    stats_url: str
    stats: AnalyzeVideoV2Stats
