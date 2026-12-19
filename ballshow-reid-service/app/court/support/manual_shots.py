from __future__ import annotations

from pathlib import Path
from dataclasses import dataclass

import cv2

from app.court.calibrator import CourtCalibrator
from app.court.rendering.court_template import FULL_COURT_LENGTH, FULL_COURT_WIDTH
from app.court.support.annotations import ShotAnnotation
from app.demo.scoring.detector import FrameDetections
from app.demo.scoring.scorer import ScoreEvent
from app.demo.tracker import Track


@dataclass(frozen=True)
class MappedShot:
    time_sec: float
    release_frame_idx: int
    track_id: int | None
    level: str
    trigger: str
    confidence: float
    court_point: tuple[float, float] | None
    made: bool
    shot_type: str | None
    source: str
    include_in_shotmap: bool
    notes: str = ""


def map_track_foot(
    calibrator: CourtCalibrator,
    x1: float,
    y1: float,
    x2: float,
    y2: float,
) -> tuple[float, float] | None:
    image_x = (x1 + x2) / 2
    image_y = y2
    try:
        court_x, court_y = calibrator.transform_point(image_x, image_y)
    except Exception:
        return None
    if not (0.0 <= court_x <= FULL_COURT_LENGTH and 0.0 <= court_y <= FULL_COURT_WIDTH):
        return None
    return round(court_x, 3), round(court_y, 3)


def mapped_shot_from_score_event(
    calibrator: CourtCalibrator,
    event: ScoreEvent,
    active_tracks: dict[int, Track],
) -> MappedShot:
    point = None
    if event.person_id is not None and event.person_id in active_tracks:
        track = active_tracks[event.person_id]
        point = map_track_foot(calibrator, track.x1, track.y1, track.x2, track.y2)
    if point is None and event.ball_pos is not None:
        point = _map_image_point(calibrator, event.ball_pos[0], event.ball_pos[1])
    return MappedShot(
        time_sec=event.time_sec,
        release_frame_idx=event.frame_idx,
        track_id=event.person_id,
        level=event.level.value,
        trigger=event.trigger,
        confidence=event.confidence,
        court_point=point,
        made=event.is_highlight_worthy,
        shot_type=None,
        source="auto",
        include_in_shotmap=event.is_highlight_worthy,
    )


def mapped_shot_from_annotation(
    annotation: ShotAnnotation,
    calibrator: CourtCalibrator,
    active_tracks: dict[int, Track],
    frame_detections: FrameDetections | None,
) -> MappedShot:
    selected_track, method = _select_track_for_annotation(active_tracks, frame_detections)
    point = None
    track_id = None
    if selected_track is not None:
        track_id = selected_track.track_id
        point = map_track_foot(
            calibrator,
            selected_track.x1,
            selected_track.y1,
            selected_track.x2,
            selected_track.y2,
        )
    if point is None and frame_detections is not None and frame_detections.has_ball:
        ball = frame_detections.balls[0]
        point = _map_image_point(calibrator, ball.x, ball.y)
        method = "ball_fallback"
    return MappedShot(
        time_sec=annotation.release_time_sec,
        release_frame_idx=annotation.release_frame_idx,
        track_id=track_id,
        level="annotation",
        trigger=f"annotation_csv:{method}",
        confidence=1.0,
        court_point=point,
        made=annotation.made,
        shot_type=annotation.shot_type,
        source="annotation",
        include_in_shotmap=annotation.include_in_shotmap,
        notes=annotation.notes,
    )


def _select_track_for_annotation(
    active_tracks: dict[int, Track],
    frame_detections: FrameDetections | None,
) -> tuple[Track | None, str]:
    tracks = list(active_tracks.values())
    if not tracks:
        return None, "no_track"
    if frame_detections is not None and frame_detections.has_ball:
        ball = frame_detections.balls[0]
        best_track = min(tracks, key=lambda track: _track_ball_distance(track, ball.x, ball.y))
        return best_track, "ball_nearest"
    if frame_detections is not None and frame_detections.has_rim:
        rim = frame_detections.rims[0]
        best_track = min(tracks, key=lambda track: _track_rim_distance(track, rim.x, rim.y))
        return best_track, "rim_nearest"
    best_track = max(tracks, key=lambda track: (track.y2 - track.y1) * (track.x2 - track.x1))
    return best_track, "largest_bbox"


def _track_ball_distance(track: Track, ball_x: float, ball_y: float) -> float:
    width = track.x2 - track.x1
    height = track.y2 - track.y1
    hand_x = (track.x1 + track.x2) / 2
    hand_y = track.y1 + height * 0.25
    center_x = (track.x1 + track.x2) / 2
    center_y = (track.y1 + track.y2) / 2
    hand_dist = ((hand_x - ball_x) ** 2 + (hand_y - ball_y) ** 2) ** 0.5
    center_dist = ((center_x - ball_x) ** 2 + (center_y - ball_y) ** 2) ** 0.5
    inside_bonus = 0.0 if (track.x1 - 0.15 * width <= ball_x <= track.x2 + 0.15 * width and track.y1 - 0.2 * height <= ball_y <= track.y2) else 200.0
    return hand_dist * 0.7 + center_dist * 0.3 + inside_bonus


def _track_rim_distance(track: Track, rim_x: float, rim_y: float) -> float:
    shoulder_x = (track.x1 + track.x2) / 2
    shoulder_y = track.y1 + (track.y2 - track.y1) * 0.35
    return ((shoulder_x - rim_x) ** 2 + (shoulder_y - rim_y) ** 2) ** 0.5


def _map_image_point(
    calibrator: CourtCalibrator,
    image_x: float,
    image_y: float,
) -> tuple[float, float] | None:
    try:
        court_x, court_y = calibrator.transform_point(image_x, image_y)
    except Exception:
        return None
    if not (0.0 <= court_x <= FULL_COURT_LENGTH and 0.0 <= court_y <= FULL_COURT_WIDTH):
        return None
    return round(court_x, 3), round(court_y, 3)


def resolve_annotation_shots(
    video_path: Path,
    annotations: list[ShotAnnotation],
    calibrator: CourtCalibrator,
    basketball_detector,
    player_detector,
    total_frames: int,
) -> list[MappedShot]:
    from app.demo.tracker import SimpleTracker

    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise ValueError(f"Unable to open video for annotation replay: {video_path}")

    resolved: list[MappedShot] = []
    for annotation in annotations:
        start_frame = max(0, annotation.release_frame_idx - 6)
        end_frame = min(total_frames - 1, annotation.release_frame_idx + 2)
        cap.set(cv2.CAP_PROP_POS_FRAMES, start_frame)
        tracker = SimpleTracker(high_thresh=0.5, low_thresh=0.2, max_lost=10)
        active_tracks: dict[int, Track] = {}
        frame_detections = None
        current_frame = start_frame

        while current_frame <= end_frame:
            ok, frame = cap.read()
            if not ok or frame is None:
                break
            detections = player_detector.detect(frame)
            tracks = tracker.update(detections)
            active_tracks = {track.track_id: track for track in tracks if track.is_active}
            if current_frame == annotation.release_frame_idx:
                frame_detections = _detect_annotation_frame(basketball_detector, frame, current_frame)
                break
            current_frame += 1

        resolved.append(
            mapped_shot_from_annotation(
                annotation=annotation,
                calibrator=calibrator,
                active_tracks=active_tracks,
                frame_detections=frame_detections,
            )
        )

    cap.release()
    return resolved


def _detect_annotation_frame(basketball_detector, frame, frame_idx: int):
    if basketball_detector is None:
        return None
    try:
        return basketball_detector.detect_frame(frame, frame_idx=frame_idx)
    except Exception:
        return None

