from __future__ import annotations

import json
import logging
import time
from dataclasses import asdict
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from app.court.analytics import compute_analytics
from app.court.analysis.constants import (
    MINIMAP_MARGIN,
    PANEL_ACCENT,
    PANEL_BG,
    PANEL_TEXT,
    PANEL_WARNING,
    REFEREE_COLOR,
)
from app.court.analysis.team_classifier import DISPLAY_TEAM_A_COLOR, DISPLAY_TEAM_B_COLOR

logger = logging.getLogger(__name__)


class AnalysisPresentationOps:
    def _render_analysis_frame(
        self,
        frame: np.ndarray,
        tracks: list[Any],
        team_assignments: dict[int, str],
        frame_idx: int,
        total_frames: int,
        bb_dets: Any,
        score_event: Any,
    ) -> np.ndarray:
        rendered = frame
        if self._renderer is not None:
            active_tracks = [track for track in tracks if track.is_active]
            track_to_person = {
                track.track_id: self._track_to_person.get(track.track_id, track.track_id)
                for track in active_tracks
            }
            rendered = self._renderer.render_frame(
                frame=frame,
                frame_idx=frame_idx,
                total_frames=total_frames,
                tracks=active_tracks,
                track_to_person=track_to_person,
                bb_dets=bb_dets,
                new_score_event=score_event,
            )
        return self._draw_detections(rendered, tracks, team_assignments)

    def _compose_output(
        self,
        annotated: np.ndarray,
        minimap_frame: np.ndarray,
        goal_count: int,
        out_size: tuple[int, int],
    ) -> np.ndarray:
        out_width, out_height = out_size
        canvas = np.full((out_height, out_width, 3), (20, 20, 20), dtype=np.uint8)
        frame_height, frame_width = annotated.shape[:2]
        mm_width, mm_height = self._minimap.size
        canvas[:frame_height, :frame_width] = annotated
        mm_x = frame_width + MINIMAP_MARGIN
        mm_y = MINIMAP_MARGIN
        canvas[mm_y:mm_y + mm_height, mm_x:mm_x + mm_width] = minimap_frame
        self._draw_metrics_panel(canvas, mm_x, mm_y + mm_height + 8, mm_width, goal_count)
        return canvas

    def _draw_metrics_panel(
        self,
        canvas: np.ndarray,
        panel_x: int,
        panel_y: int,
        panel_w: int,
        goal_count: int,
    ) -> None:
        panel_h = 140
        padding = 8
        overlay = canvas.copy()
        cv2.rectangle(
            overlay,
            (panel_x, panel_y),
            (panel_x + panel_w, panel_y + panel_h),
            PANEL_BG,
            cv2.FILLED,
        )
        cv2.addWeighted(overlay, 0.75, canvas, 0.25, 0, canvas)
        cv2.rectangle(
            canvas,
            (panel_x, panel_y),
            (panel_x + panel_w, panel_y + panel_h),
            (60, 60, 60),
            1,
        )
        tx = panel_x + padding
        ty = panel_y + 20
        cv2.putText(
            canvas,
            "BallShow Court Analysis",
            (tx, ty),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.50,
            (220, 220, 220),
            1,
        )
        ty += 24
        unique_persons = len(set(self._track_to_person.values())) if self._track_to_person else 0
        cv2.putText(
            canvas,
            f"Players(now): {self._current_on_court_player_count}  Refs(now): {self._current_on_court_referee_count}",
            (tx, ty),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.45,
            PANEL_TEXT,
            1,
        )
        ty += 22
        cv2.putText(
            canvas,
            f"Peak on-court: {self._peak_on_court_player_count}  Unique(video): {unique_persons}",
            (tx, ty),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.45,
            PANEL_TEXT,
            1,
        )
        calibrated = self._calibrator.is_calibrated
        cal_source = self._calibrator.source or "none"
        cal_err = self._calibrator.reprojection_error
        if calibrated:
            err_str = f"  err: {cal_err:.1f}" if cal_err is not None else ""
            cal_text = f"Calibration: {cal_source}{err_str}"
            cal_color = PANEL_ACCENT
        else:
            cal_text = "Calibration: none"
            cal_color = PANEL_WARNING
        cv2.putText(canvas, cal_text, (tx, ty), cv2.FONT_HERSHEY_SIMPLEX, 0.45, cal_color, 1)
        ty += 22
        cv2.putText(
            canvas,
            f"Goals: {goal_count}",
            (tx, ty),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.50,
            PANEL_ACCENT,
            1,
        )
        ty += 22
        if self._person_registry is not None:
            reid_color = PANEL_ACCENT if self._recovery_count > 0 else PANEL_TEXT
            cv2.putText(
                canvas,
                f"ReID recoveries: {self._recovery_count}",
                (tx, ty),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.45,
                reid_color,
                1,
            )

    def _draw_detections(
        self,
        frame: np.ndarray,
        tracks: list[Any],
        team_assignments: dict[int, str],
    ) -> np.ndarray:
        out = frame.copy()
        a_color = self._display_color("A")
        b_color = self._display_color("B")
        for track in tracks:
            if not track.is_active:
                continue
            is_referee = getattr(track, "label", "player") == "referee"
            team = team_assignments.get(track.track_id, "A")
            color = REFEREE_COLOR if is_referee else (a_color if team == "A" else b_color)
            x1, y1, x2, y2 = int(track.x1), int(track.y1), int(track.x2), int(track.y2)
            cv2.rectangle(out, (x1, y1), (x2, y2), color, 2)
            label = self._display_track_label(track)
            (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.45, 1)
            tag_x1 = x1
            tag_y1 = max(0, y1 - th - 8)
            tag_x2 = x1 + tw + 6
            tag_y2 = y1
            cv2.rectangle(out, (tag_x1, tag_y1), (tag_x2, tag_y2), color, cv2.FILLED)
            cv2.putText(
                out,
                label,
                (tag_x1 + 3, tag_y2 - 4),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.45,
                (255, 255, 255),
                1,
            )
        return out

    @staticmethod
    def _display_track_label(track: Any) -> str:
        if getattr(track, "label", "player") == "referee":
            return "REF"
        return f"T{getattr(track, 'track_id', '?')}"

    def _display_color(self, team: str) -> tuple[int, int, int]:
        if team == "A":
            return getattr(self._team_classifier, "display_team_a_bgr", None) or DISPLAY_TEAM_A_COLOR
        return getattr(self._team_classifier, "display_team_b_bgr", None) or DISPLAY_TEAM_B_COLOR

    def _build_output_size(self, frame_width: int, frame_height: int) -> tuple[int, int]:
        mm_width, mm_height = self._minimap.size
        right_panel_height = mm_height + MINIMAP_MARGIN * 2 + 8 + 140 + 10
        return frame_width + mm_width + MINIMAP_MARGIN * 2, max(frame_height, right_panel_height)

    def _write_outputs(
        self,
        output_dir: Path,
        all_trajectories: dict[str, list[tuple[float, float, float]]],
        stats: Any,
    ) -> None:
        analytics_result = compute_analytics(all_trajectories)
        if all_trajectories:
            stamp = int(time.time())
            raw_trajectory_image = self._trajectory_viz.draw_trajectory(all_trajectories, time_color=True)
            cv2.imwrite(str(output_dir / f"trajectory_{stamp}.png"), raw_trajectory_image)
            movement_map_image = self._trajectory_viz.draw_movement_map(analytics_result)
            cv2.imwrite(str(output_dir / f"movement_map_{stamp}.png"), movement_map_image)
        analytics_data = {
            "player_stats": [asdict(player_stats) for player_stats in analytics_result.player_stats],
            "summary": analytics_result.summary,
        }
        (output_dir / "analytics.json").write_text(
            json.dumps(analytics_data, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        logger.info(
            "Analytics: %d qualified / %d total players, avg_speed=%.1f km/h, avg_distance=%.1f m",
            int(analytics_result.summary.get("qualified_players", 0)),
            int(analytics_result.summary.get("total_players", 0)),
            analytics_result.summary.get("avg_speed_kmh", 0.0),
            analytics_result.summary.get("avg_distance_m", 0.0),
        )
        stats_dict = asdict(stats)
        stats_dict["analytics_summary"] = analytics_result.summary
        (output_dir / "stats.json").write_text(
            json.dumps(stats_dict, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )

