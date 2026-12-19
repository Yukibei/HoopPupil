from __future__ import annotations

import logging
import os
import time
from dataclasses import dataclass
from pathlib import Path

import cv2

from app.court.calibrator import CourtCalibrator
from app.court.rendering.heatmap import ShotHeatmapGenerator
from app.court.support.annotations import ShotAnnotation
from app.court.support.calibration.runtime import resolve_video_calibration
from app.court.support.manual_shots import (
    MappedShot,
    map_track_foot,
    mapped_shot_from_score_event,
    resolve_annotation_shots,
)
from app.court.rendering.trajectory import TrajectoryVisualizer
from app.demo.scoring.scorer import ScoringContext

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class VideoAnalysisResult:
    trajectory_path: Path | None
    heatmap_path: Path | None
    zone_chart_path: Path | None
    total_frames: int
    processed_frames: int
    player_count: int
    shot_count: int
    made_count: int
    shotmap_count: int
    annotation_driven: bool
    two_point_count: int
    three_point_count: int
    free_throw_count: int
    has_basketball_detection: bool
    calibration_mode: str
    calibration_source: str | None
    calibration_fallback: bool
    visible_keypoint_count: int
    inlier_ratio: float
    reprojection_error: float | None
    calibration_frame_idx: int | None
    calibration_time_sec: float | None
    mapped_shots: list[MappedShot]


def analyze_video_to_court_assets(
    video_path: Path,
    output_dir: Path,
    calibrator: CourtCalibrator,
    heatmap_generator: ShotHeatmapGenerator,
    trajectory_visualizer: TrajectoryVisualizer,
    frame_interval: int = 5,
    calibration_mode: str = "auto",
    court_type: str = "indoor",
    annotations: list[ShotAnnotation] | None = None,
) -> VideoAnalysisResult:
    from app.demo.detector import PlayerDetector
    from app.demo.tracker import SimpleTracker

    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise ValueError(f"Unable to open video: {video_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    if total_frames < 30:
        cap.release()
        raise ValueError("Video is too short, at least 30 frames are required.")

    calibration = resolve_video_calibration(
        cap=cap,
        fps=fps,
        total_frames=total_frames,
        calibrator=calibrator,
        calibration_mode=calibration_mode,
        court_type=court_type,
    )
    annotation_mode = bool(annotations)

    cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
    player_detector = PlayerDetector(model_path="yolov8n.pt", conf_threshold=0.4, min_area=1500)
    tracker = SimpleTracker(high_thresh=0.5, low_thresh=0.2, max_lost=30)
    basketball_detector = _build_basketball_detector()
    scoring = ScoringContext(fps=fps) if basketball_detector is not None and not annotation_mode else None

    all_trajectories: dict[str, list[tuple[float, float, float]]] = {}
    auto_mapped_shots: list[MappedShot] = []
    processed_frames = 0
    frame_idx = 0

    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if frame_idx % frame_interval != 0:
            frame_idx += 1
            continue

        detections = player_detector.detect(frame)
        tracks = tracker.update(detections)
        active_tracks = {track.track_id: track for track in tracks if track.is_active}
        person_id_map = {track_id: track_id for track_id in active_tracks}
        current_time = frame_idx / fps

        for track_id, track in active_tracks.items():
            mapped = map_track_foot(calibrator, track.x1, track.y1, track.x2, track.y2)
            if mapped is None:
                continue
            all_trajectories.setdefault(str(track_id), []).append((mapped[0], mapped[1], current_time))

        if basketball_detector is not None and scoring is not None:
            event = _detect_scoring_event(
                basketball_detector,
                scoring,
                frame,
                frame_idx,
                person_id_map=person_id_map,
                tracks=tracks,
            )
            if event is not None:
                auto_mapped_shots.append(mapped_shot_from_score_event(calibrator, event, active_tracks))

        processed_frames += 1
        if processed_frames % 100 == 0:
            logger.info("Court video analysis: processed %d/%d frames", frame_idx, total_frames)
        frame_idx += 1

    cap.release()
    mapped_shots = (
        resolve_annotation_shots(
            video_path=video_path,
            annotations=annotations or [],
            calibrator=calibrator,
            basketball_detector=basketball_detector,
            player_detector=player_detector,
            total_frames=total_frames,
        )
        if annotation_mode
        else auto_mapped_shots
    )
    shot_positions: list[tuple[float, float]] = []
    shot_results: list[bool] = []
    for shot in mapped_shots:
        _append_shotmap_inputs(shot, shot_positions, shot_results)

    output_dir.mkdir(parents=True, exist_ok=True)
    stamp = int(time.time())
    trajectory_path = None
    heatmap_path = None
    zone_chart_path = None

    if all_trajectories:
        trajectory_image = trajectory_visualizer.draw_trajectory(all_trajectories, time_color=True)
        trajectory_path = output_dir / f"trajectory_{stamp}.png"
        cv2.imwrite(str(trajectory_path), trajectory_image)

    if shot_positions:
        heatmap_image = heatmap_generator.generate_kde_heatmap(
            shot_positions,
            shot_results if shot_results else None,
        )
        heatmap_path = output_dir / f"heatmap_{stamp}.png"
        cv2.imwrite(str(heatmap_path), heatmap_image)
        if shot_results:
            zone_chart_image = heatmap_generator.generate_zone_chart(shot_positions, shot_results)
            zone_chart_path = output_dir / f"zone_{stamp}.png"
            cv2.imwrite(str(zone_chart_path), zone_chart_image)

    return VideoAnalysisResult(
        trajectory_path=trajectory_path,
        heatmap_path=heatmap_path,
        zone_chart_path=zone_chart_path,
        total_frames=total_frames,
        processed_frames=processed_frames,
        player_count=len(all_trajectories),
        shot_count=len(mapped_shots),
        made_count=sum(1 for shot in mapped_shots if shot.made),
        shotmap_count=sum(1 for shot in mapped_shots if shot.include_in_shotmap and shot.court_point is not None),
        annotation_driven=annotation_mode,
        two_point_count=sum(1 for shot in mapped_shots if shot.shot_type == "2pt"),
        three_point_count=sum(1 for shot in mapped_shots if shot.shot_type == "3pt"),
        free_throw_count=sum(1 for shot in mapped_shots if shot.shot_type == "free_throw"),
        has_basketball_detection=basketball_detector is not None,
        calibration_mode=calibration_mode,
        calibration_source=calibration.source,
        calibration_fallback=calibration.source == "linear_fallback",
        visible_keypoint_count=calibration.visible_keypoint_count,
        inlier_ratio=calibration.inlier_ratio,
        reprojection_error=calibration.reprojection_error,
        calibration_frame_idx=calibration.frame_idx,
        calibration_time_sec=calibration.time_sec,
        mapped_shots=mapped_shots,
    )


def _build_basketball_detector():
    api_key = os.getenv("ROBOFLOW_API_KEY", "")
    if not api_key:
        logger.info("ROBOFLOW_API_KEY not set, court video analysis will run without basketball detection.")
        return None
    try:
        from app.demo.scoring.detector import BasketballDetector

        return BasketballDetector(api_key=api_key)
    except Exception:
        logger.exception("Failed to initialize BasketballDetector, falling back to player-only mode.")
        return None


def _detect_scoring_event(
    basketball_detector,
    scoring: ScoringContext,
    frame,
    frame_idx: int,
    person_id_map: dict[int, int],
    tracks: list[object],
):
    try:
        frame_dets = basketball_detector.detect_frame(frame, frame_idx=frame_idx)
        return scoring.process_frame(frame_dets, person_map=person_id_map, tracks=tracks)
    except Exception:
        logger.exception("Basketball detection failed at frame %d", frame_idx)
        return None


def _append_shotmap_inputs(
    shot: MappedShot,
    shot_positions: list[tuple[float, float]],
    shot_results: list[bool],
) -> None:
    if shot.court_point is None or not shot.include_in_shotmap:
        return
    shot_positions.append(shot.court_point)
    shot_results.append(shot.made)

