from __future__ import annotations

from collections.abc import Sequence

import cv2
import numpy as np

from app.demo.scoring.detector import FrameDetections
from app.demo.scoring.scorer import ScoreEvent
from app.demo.tracker import Track
from app.demo.visualizer import draw_tracks
from app.pose.schemas import Keypoint, PoseResult

TOP_BAR_HEIGHT = 40
BOTTOM_PANEL_HEIGHT = 80
FLASH_DURATION = 30
SKELETON_CONNECTIONS = [
    ("left_shoulder", "right_shoulder"),
    ("left_shoulder", "left_elbow"),
    ("left_elbow", "left_wrist"),
    ("right_shoulder", "right_elbow"),
    ("right_elbow", "right_wrist"),
    ("left_shoulder", "left_hip"),
    ("right_shoulder", "right_hip"),
    ("left_hip", "right_hip"),
    ("left_hip", "left_knee"),
    ("left_knee", "left_ankle"),
    ("right_hip", "right_knee"),
    ("right_knee", "right_ankle"),
]
UPPER_BODY_CONNECTIONS = {
    ("left_shoulder", "right_shoulder"),
    ("left_shoulder", "left_elbow"),
    ("left_elbow", "left_wrist"),
    ("right_shoulder", "right_elbow"),
    ("right_elbow", "right_wrist"),
}
LOWER_BODY_CONNECTIONS = {
    ("left_hip", "left_knee"),
    ("left_knee", "left_ankle"),
    ("right_hip", "right_knee"),
    ("right_knee", "right_ankle"),
}


class AnalysisRenderer:
    def __init__(self, width: int, height: int, fps: float):
        self.width = width
        self.height = height
        self.fps = fps
        self.score_events: list[ScoreEvent] = []
        self.person_scores: dict[int, int] = {}

    def render_frame(
        self,
        frame: np.ndarray,
        frame_idx: int,
        total_frames: int,
        tracks: list[Track],
        track_to_person: dict[int, int],
        bb_dets: FrameDetections,
        skeleton: PoseResult | None = None,
        new_score_event: ScoreEvent | None = None,
    ) -> np.ndarray:
        out = frame.copy()
        out = self._draw_ball_rim(out, bb_dets)
        out = self._draw_tracks_enhanced(out, tracks, track_to_person)
        out = self._draw_score_flash(out, frame_idx, new_score_event)
        if skeleton is not None:
            out = self._draw_skeleton(out, skeleton)
        out = self._draw_top_bar(out, frame_idx, total_frames, len(tracks))
        out = self._draw_bottom_panel(out)
        return out

    def _record_score_event(self, event: ScoreEvent) -> None:
        self.score_events.append(event)
        if event.person_id is not None:
            self.person_scores[event.person_id] = self.person_scores.get(event.person_id, 0) + 1

    def _draw_top_bar(self, frame: np.ndarray, frame_idx: int, total_frames: int, player_count: int) -> np.ndarray:
        frame = self._apply_panel(frame, (0, 0), (self.width, TOP_BAR_HEIGHT), (12, 12, 12), 0.72)
        time_sec = frame_idx / max(self.fps, 1e-6)
        time_text = f"{int(time_sec // 60):02d}:{int(time_sec % 60):02d}"
        left_text = "BallShow AI"
        center_text = f"Frame {frame_idx}/{total_frames} | {time_text}"
        right_text = f"Players: {player_count} | Goals: {len(self.score_events)}"

        cv2.rectangle(frame, (10, 10), (16, 30), (255, 120, 0), -1)
        cv2.putText(frame, left_text, (24, 26), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        cv2.putText(frame, center_text, (self.width // 2 - 120, 26), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 2)
        text_size, _ = cv2.getTextSize(right_text, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 2)
        cv2.putText(
            frame,
            right_text,
            (max(12, self.width - text_size[0] - 12), 26),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            (180, 255, 180),
            2,
        )
        return frame

    def _draw_ball_rim(self, frame: np.ndarray, bb_dets: FrameDetections) -> np.ndarray:
        for ball in bb_dets.balls:
            center = (int(ball.x), int(ball.y))
            radius = max(8, int(max(ball.width, ball.height) / 2))
            cv2.circle(frame, center, radius, (80, 255, 80), 2)
            self._draw_tag(frame, "BALL", (center[0] - 24, center[1] - radius - 10), (80, 255, 80))

        for rim in bb_dets.rims:
            x1, y1, x2, y2 = int(rim.x1), int(rim.y1), int(rim.x2), int(rim.y2)
            cv2.rectangle(frame, (x1, y1), (x2, y2), (255, 120, 0), 2)
            self._draw_tag(frame, "RIM", (x1, max(16, y1 - 8)), (255, 120, 0))

        if bb_dets.shoots:
            det = bb_dets.shoots[0]
            self._draw_tag(frame, "SHOOT", (int(det.x1), max(18, int(det.y1) - 12)), (0, 220, 255))

        if bb_dets.mades:
            det = bb_dets.mades[0]
            self._draw_tag(frame, "MADE!", (int(det.x1), max(18, int(det.y1) - 12)), (40, 40, 255))
        return frame

    def _draw_tracks_enhanced(
        self,
        frame: np.ndarray,
        tracks: list[Track],
        track_to_person: dict[int, int],
    ) -> np.ndarray:
        out = draw_tracks(frame, tracks, track_to_person)
        for track in tracks:
            person_id = track_to_person.get(track.track_id)
            if person_id is None:
                continue
            goals = self.person_scores.get(person_id, 0)
            label = f"P{person_id} | {goals} Goals"
            self._draw_tag(out, label, (int(track.x1), min(self.height - 8, int(track.y2) + 18)), (80, 80, 80))
        return out

    def _draw_score_flash(self, frame: np.ndarray, frame_idx: int, event: ScoreEvent | None) -> np.ndarray:
        if event is not None:
            self._record_score_event(event)
        for event in reversed(self.score_events):
            elapsed = frame_idx - event.frame_idx
            if elapsed < 0 or elapsed >= FLASH_DURATION:
                continue
            alpha = 1.0 - elapsed / FLASH_DURATION
            overlay = frame.copy()
            person_text = f"P{event.person_id}" if event.person_id is not None else "Unknown"
            text = f"GOAL! {person_text}"
            text_size, _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, 1.5, 4)
            org = ((self.width - text_size[0]) // 2, (self.height + text_size[1]) // 2)
            cv2.putText(overlay, text, org, cv2.FONT_HERSHEY_SIMPLEX, 1.5, (255, 255, 255), 6)
            cv2.putText(overlay, text, org, cv2.FONT_HERSHEY_SIMPLEX, 1.5, (30, 30, 255), 3)
            return cv2.addWeighted(overlay, alpha, frame, 1 - alpha, 0)
        return frame

    def _draw_bottom_panel(self, frame: np.ndarray) -> np.ndarray:
        top = self.height - BOTTOM_PANEL_HEIGHT
        frame = self._apply_panel(frame, (0, top), (self.width, self.height), (12, 12, 12), 0.72)

        cv2.putText(frame, "Score Board", (12, top + 24), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 220, 80), 2)
        score_items = sorted(self.person_scores.items(), key=lambda item: (-item[1], item[0]))
        score_text = "  ".join(f"P{pid}: {score}" for pid, score in score_items[:4]) or "No goals yet"
        cv2.putText(frame, score_text, (12, top + 52), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 2)
        cv2.putText(frame, "Mini-map (v2)", (self.width // 2 - 60, top + 52), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (120, 120, 120), 1)

        recent_text = "Recent: "
        if self.score_events:
            recent_events = self.score_events[-3:]
            recent_text += " | ".join(self._format_recent_event(event) for event in recent_events)
        else:
            recent_text += "No events"
        cv2.putText(frame, recent_text, (self.width // 2 - 80, top + 40), cv2.FONT_HERSHEY_SIMPLEX, 0.48, (180, 230, 255), 2)
        return frame

    def _draw_skeleton(self, frame: np.ndarray, skeleton: PoseResult) -> np.ndarray:
        keypoints = {kp.name: kp for kp in skeleton.keypoints if kp.confidence >= 0.35}
        for start_name, end_name in SKELETON_CONNECTIONS:
            start = keypoints.get(start_name)
            end = keypoints.get(end_name)
            if start is None or end is None:
                continue
            cv2.line(frame, self._to_pixel(start), self._to_pixel(end), self._connection_color(start_name, end_name), 2)

        for keypoint in keypoints.values():
            cv2.circle(frame, self._to_pixel(keypoint), 4, self._joint_color(keypoint.name), -1)
        return frame

    def _to_pixel(self, keypoint: Keypoint) -> tuple[int, int]:
        x = int(np.clip(keypoint.x, 0.0, 1.0) * self.width)
        y = int(np.clip(keypoint.y, 0.0, 1.0) * self.height)
        return (x, y)

    def _format_recent_event(self, event: ScoreEvent) -> str:
        time_sec = event.time_sec
        time_text = f"{int(time_sec // 60):02d}:{int(time_sec % 60):02d}"
        person_text = f"P{event.person_id}" if event.person_id is not None else "Unknown"
        return f"{time_text} {person_text} GOAL"

    @staticmethod
    def _connection_color(start_name: str, end_name: str) -> tuple[int, int, int]:
        pair = (start_name, end_name)
        if pair in UPPER_BODY_CONNECTIONS or (end_name, start_name) in UPPER_BODY_CONNECTIONS:
            return (255, 120, 0)
        if pair in LOWER_BODY_CONNECTIONS or (end_name, start_name) in LOWER_BODY_CONNECTIONS:
            return (0, 165, 255)
        return (90, 220, 120)

    @staticmethod
    def _joint_color(name: str) -> tuple[int, int, int]:
        if name.startswith("left_shoulder") or name.startswith("right_shoulder") or name.startswith("left_elbow") or name.startswith("right_elbow") or name.startswith("left_wrist") or name.startswith("right_wrist"):
            return (255, 120, 0)
        if name.startswith("left_knee") or name.startswith("right_knee") or name.startswith("left_ankle") or name.startswith("right_ankle"):
            return (0, 165, 255)
        return (90, 220, 120)

    @staticmethod
    def _apply_panel(
        frame: np.ndarray,
        start: tuple[int, int],
        end: tuple[int, int],
        color: tuple[int, int, int],
        alpha: float,
    ) -> np.ndarray:
        overlay = frame.copy()
        cv2.rectangle(overlay, start, end, color, -1)
        return cv2.addWeighted(overlay, alpha, frame, 1 - alpha, 0)

    @staticmethod
    def _draw_tag(
        frame: np.ndarray,
        text: str,
        anchor: tuple[int, int],
        color: tuple[int, int, int],
    ) -> None:
        x, y = anchor
        text_size, _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 2)
        x = max(0, x)
        y = max(18, y)
        cv2.rectangle(frame, (x, y - 16), (x + text_size[0] + 8, y + 4), color, -1)
        cv2.putText(frame, text, (x + 4, y - 2), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 2)
