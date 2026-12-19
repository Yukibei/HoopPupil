from __future__ import annotations

from pathlib import Path
from typing import Protocol

from app.court.analysis_pipeline import AnalysisStats
from app.court.schemas import (
    AnalyzeVideoResponse,
    AnalyzeVideoShot,
    AnalyzeVideoStats,
    AnalyzeVideoV2Response,
    AnalyzeVideoV2Stats,
    CalibrationResponse,
)
from app.court.video_analysis import VideoAnalysisResult


class CalibrationLike(Protocol):
    success: bool
    source: str | None
    inlier_ratio: float
    visible_keypoint_count: int
    reprojection_error: float | None
    message: str | None



def build_calibration_response(result: CalibrationLike) -> CalibrationResponse:
    return CalibrationResponse(
        success=result.success,
        source=result.source,
        inlier_ratio=result.inlier_ratio,
        visible_keypoint_count=result.visible_keypoint_count,
        reprojection_error=result.reprojection_error,
        message=result.message,
    )



def build_analyze_video_response(result: VideoAnalysisResult) -> AnalyzeVideoResponse:
    return AnalyzeVideoResponse(
        trajectory_url=f"/court/output/{result.trajectory_path.name}" if result.trajectory_path else None,
        heatmap_url=f"/court/output/{result.heatmap_path.name}" if result.heatmap_path else None,
        zone_chart_url=f"/court/output/{result.zone_chart_path.name}" if result.zone_chart_path else None,
        stats=AnalyzeVideoStats(
            total_frames=result.total_frames,
            processed_frames=result.processed_frames,
            player_count=result.player_count,
            shot_count=result.shot_count,
            made_count=result.made_count,
            shotmap_count=result.shotmap_count,
            annotation_driven=result.annotation_driven,
            two_point_count=result.two_point_count,
            three_point_count=result.three_point_count,
            free_throw_count=result.free_throw_count,
            has_basketball_detection=result.has_basketball_detection,
            calibration_mode=result.calibration_mode,
            calibration_source=result.calibration_source,
            calibration_fallback=result.calibration_fallback,
            visible_keypoint_count=result.visible_keypoint_count,
            inlier_ratio=result.inlier_ratio,
            reprojection_error=result.reprojection_error,
            calibration_frame_idx=result.calibration_frame_idx,
            calibration_time_sec=result.calibration_time_sec,
        ),
        shots=[
            AnalyzeVideoShot(
                time_sec=round(shot.time_sec, 3),
                release_frame_idx=shot.release_frame_idx,
                track_id=shot.track_id,
                level=shot.level,
                trigger=shot.trigger,
                confidence=round(shot.confidence, 3),
                court_x=shot.court_point[0] if shot.court_point else None,
                court_y=shot.court_point[1] if shot.court_point else None,
                made=shot.made,
                shot_type=shot.shot_type,
                source=shot.source,
                include_in_shotmap=shot.include_in_shotmap,
                notes=shot.notes,
            )
            for shot in result.mapped_shots
        ],
    )



def build_analyze_video_v2_response(
    request_id: str,
    stats: AnalysisStats,
    movement_video_path: Path | None,
    movement_map_path: Path | None,
    trajectory_path: Path | None,
) -> AnalyzeVideoV2Response:
    output_prefix = f"/court/output/analysis_v2/{request_id}"
    return AnalyzeVideoV2Response(
        request_id=request_id,
        video_url=f"{output_prefix}/analysis_video.mp4",
        movement_video_url=f"{output_prefix}/{movement_video_path.name}" if movement_video_path else None,
        movement_map_url=f"{output_prefix}/{movement_map_path.name}" if movement_map_path else None,
        trajectory_url=f"{output_prefix}/{trajectory_path.name}" if trajectory_path else None,
        stats_url=f"{output_prefix}/stats.json",
        stats=AnalyzeVideoV2Stats(
            total_frames=stats.total_frames,
            processed_frames=stats.processed_frames,
            player_count=stats.player_count,
            goal_count=stats.goal_count,
            calibration_success_rate=stats.calibration_success_rate,
            team_a_players=stats.team_a_players,
            team_b_players=stats.team_b_players,
            processing_fps=stats.processing_fps,
            unique_player_count=stats.unique_player_count,
            peak_referee_count=stats.peak_referee_count,
            peak_active_tracks=stats.peak_active_tracks,
            peak_player_detections=stats.peak_player_detections,
            peak_referee_detections=stats.peak_referee_detections,
        ),
    )
