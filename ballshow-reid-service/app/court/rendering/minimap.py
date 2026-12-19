"""Real-time overhead minimap renderer."""
from __future__ import annotations

import math

import cv2
import numpy as np

from app.court.rendering.court_template import FULL_COURT_LENGTH, FULL_COURT_WIDTH, draw_full_court_template

DEFAULT_TEAM_A_COLOR = (60, 180, 255)
DEFAULT_TEAM_B_COLOR = (255, 100, 60)
FLASH_FRAMES = 25
REFEREE_COLOR = (120, 120, 120)


class MiniMap:
    """Render real-time overhead minimap on the full-court diagram."""

    def __init__(
        self,
        width: int = 400,
        height: int = 220,
        fps: float = 30.0,
        show_voronoi: bool = True,
    ) -> None:
        self._width = width
        self._height = height
        self._fps = fps
        self._show_voronoi = show_voronoi
        self._flash_remaining = 0
        self._court_img, self._coord_to_px = draw_full_court_template(
            width_px=width,
            height_px=height,
        )
        self._frame_count = 0

    @property
    def size(self) -> tuple[int, int]:
        return self._width, self._height

    def trigger_goal_flash(self) -> None:
        self._flash_remaining = FLASH_FRAMES

    def reset_temporal_state(self) -> None:
        self._court_img, self._coord_to_px = draw_full_court_template(
            width_px=self._width,
            height_px=self._height,
        )

    def render(
        self,
        team_a: list[tuple[float, float, str | int]],
        team_b: list[tuple[float, float, str | int]],
        referees: list[tuple[float, float]] | None = None,
        ball_court_pos: tuple[float, float] | None = None,
        ball_holder_id: str | int | None = None,
        team_a_color: tuple[int, int, int] | None = None,
        team_b_color: tuple[int, int, int] | None = None,
    ) -> np.ndarray:
        self._frame_count += 1
        court = self._court_img.copy()
        team_a_dot_color = team_a_color or DEFAULT_TEAM_A_COLOR
        team_b_dot_color = team_b_color or DEFAULT_TEAM_B_COLOR

        if self._flash_remaining > 0:
            alpha = self._flash_remaining / FLASH_FRAMES
            overlay = court.copy()
            overlay[:] = (200, 255, 200)
            court = cv2.addWeighted(overlay, alpha * 0.3, court, 1 - alpha * 0.3, 0)
            self._flash_remaining -= 1

        if self._show_voronoi and team_a_color and team_b_color:
            court = self._draw_voronoi(court, team_a, team_b, team_a_color, team_b_color)

        for ref_x, ref_y in referees or []:
            px, py = self._safe_px(ref_x, ref_y)
            cv2.rectangle(court, (px - 3, py - 3), (px + 3, py + 3), REFEREE_COLOR, -1)

        pulse = 1 + int(2 * abs(math.sin(self._frame_count * 0.15)))
        for cx, cy, pid in team_b:
            self._draw_player_dot(court, cx, cy, pid, team_b_dot_color, pulse, ball_holder_id)
        for cx, cy, pid in team_a:
            self._draw_player_dot(court, cx, cy, pid, team_a_dot_color, pulse, ball_holder_id)

        if ball_court_pos is not None:
            bx, by = ball_court_pos
            px, py = self._safe_px(bx, by)
            cv2.circle(court, (px, py), 4, (0, 140, 255), -1)
            cv2.circle(court, (px, py), 5, (255, 255, 255), 1)

        return court

    def _draw_player_dot(
        self,
        court: np.ndarray,
        cx: float,
        cy: float,
        pid: str | int,
        color: tuple[int, int, int],
        pulse: int,
        ball_holder_id: str | int | None,
    ) -> None:
        px, py = self._safe_px(cx, cy)
        radius = 7 + pulse

        if ball_holder_id is not None and str(pid) == str(ball_holder_id):
            cv2.circle(court, (px, py), radius + 4, (0, 255, 255), 2, cv2.LINE_AA)

        cv2.circle(court, (px, py), radius, color, -1, cv2.LINE_AA)
        cv2.circle(court, (px, py), radius, (40, 40, 40), 1, cv2.LINE_AA)

        label = str(pid)
        text_size, _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.28, 1)
        tx = px - text_size[0] // 2
        ty = py + text_size[1] // 2
        cv2.putText(
            court,
            label,
            (tx, ty),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.28,
            (255, 255, 255),
            1,
            cv2.LINE_AA,
        )

    def _draw_voronoi(
        self,
        court: np.ndarray,
        team_a: list[tuple[float, float, str | int]],
        team_b: list[tuple[float, float, str | int]],
        a_color: tuple[int, int, int],
        b_color: tuple[int, int, int],
    ) -> np.ndarray:
        n_a, n_b = len(team_a), len(team_b)
        if n_a < 1 or n_b < 1 or (n_a + n_b) < 3:
            return court

        h, w = court.shape[:2]
        a_pts = np.array([self._safe_px(cx, cy) for cx, cy, _ in team_a], dtype=np.float32)
        b_pts = np.array([self._safe_px(cx, cy) for cx, cy, _ in team_b], dtype=np.float32)

        step = 4
        ys, xs = np.mgrid[0:h:step, 0:w:step]
        grid = np.stack([xs, ys], axis=-1).astype(np.float32)

        diff_a = grid[:, :, np.newaxis, :] - a_pts[np.newaxis, np.newaxis, :, :]
        min_dist_a = np.sqrt((diff_a ** 2).sum(axis=-1)).min(axis=-1)

        diff_b = grid[:, :, np.newaxis, :] - b_pts[np.newaxis, np.newaxis, :, :]
        min_dist_b = np.sqrt((diff_b ** 2).sum(axis=-1)).min(axis=-1)

        margin = 2.0
        team_mask = np.where(
            min_dist_a < min_dist_b - margin,
            0,
            np.where(min_dist_b < min_dist_a - margin, 1, -1),
        )

        gh, gw = team_mask.shape
        small_overlay = np.zeros((gh, gw, 3), dtype=np.uint8)
        small_overlay[team_mask == 0] = a_color
        small_overlay[team_mask == 1] = b_color

        overlay = cv2.resize(small_overlay, (w, h), interpolation=cv2.INTER_LINEAR)
        mask_full = cv2.resize(
            (team_mask >= 0).astype(np.uint8) * 255,
            (w, h),
            interpolation=cv2.INTER_NEAREST,
        )
        blend = cv2.addWeighted(overlay, 0.12, court, 0.88, 0)
        return np.where(mask_full[:, :, np.newaxis] > 0, blend, court)

    def _safe_px(self, cx: float, cy: float) -> tuple[int, int]:
        cx = max(0.0, min(FULL_COURT_LENGTH, cx))
        cy = max(0.0, min(FULL_COURT_WIDTH, cy))
        return self._coord_to_px(cx, cy)

