"""Court movement visualizations for tactical review outputs."""
from __future__ import annotations

import cv2
import numpy as np

from app.court.analytics import AnalyticsResult
from app.court.rendering.court_template import FULL_COURT_LENGTH, FULL_COURT_WIDTH, draw_full_court_template

_HALF_COURT_X = FULL_COURT_LENGTH / 2.0
_COURT_CENTER_Y = FULL_COURT_WIDTH / 2.0
_PAINT_DEPTH = 5.79
_PAINT_HALF_WIDTH = 2.44
_MIDRANGE_DEPTH = 8.84
_TITLE_ORIGIN = (88, 28)
_SUBTITLE_ORIGIN = (88, 46)


class TrajectoryVisualizer:
    """Draw raw trajectories and readable movement maps on a court diagram."""

    PLAYER_COLORS = [
        (220, 60, 60),
        (60, 160, 60),
        (60, 60, 220),
        (200, 180, 40),
        (180, 60, 200),
        (40, 180, 180),
        (255, 120, 40),
        (120, 80, 40),
    ]
    ZONE_LABELS = {
        "L-perimeter": "左侧外线",
        "L-midrange": "左侧中距离",
        "L-paint": "左侧禁区",
        "R-paint": "右侧禁区",
        "R-midrange": "右侧中距离",
        "R-perimeter": "右侧外线",
    }
    ZONE_ANCHORS = {
        "L-perimeter": (10.2, 2.3),
        "L-midrange": (4.2, 3.9),
        "L-paint": (2.1, _COURT_CENTER_Y),
        "R-paint": (FULL_COURT_LENGTH - 2.1, _COURT_CENTER_Y),
        "R-midrange": (FULL_COURT_LENGTH - 4.2, 3.9),
        "R-perimeter": (FULL_COURT_LENGTH - 10.2, 2.3),
    }
    ZONE_ORDER = (
        "L-perimeter",
        "L-midrange",
        "L-paint",
        "R-paint",
        "R-midrange",
        "R-perimeter",
    )

    def __init__(self) -> None:
        self._court_img, self._coord_to_px = draw_full_court_template()

    def draw_trajectory(
        self,
        player_trajectories: dict[str, list[tuple[float, float, float | None]]],
        time_color: bool = True,
    ) -> np.ndarray:
        court = self._court_img.copy()
        for idx, (player_id, trajectory) in enumerate(player_trajectories.items()):
            if len(trajectory) < 2:
                continue
            base_color = self.PLAYER_COLORS[idx % len(self.PLAYER_COLORS)]
            points = [self._coord_to_px(x, y) for x, y, _ in trajectory]
            for point_idx in range(1, len(points)):
                color = self._trajectory_segment_color(base_color, point_idx, len(points), time_color)
                cv2.line(court, points[point_idx - 1], points[point_idx], color, 2, cv2.LINE_AA)
            cv2.circle(court, points[0], 5, base_color, -1)
            cv2.circle(court, points[0], 5, (40, 40, 40), 1)
            cv2.putText(
                court,
                f"P{player_id}",
                (points[0][0] + 8, points[0][1] - 5),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.40,
                base_color,
                1,
                cv2.LINE_AA,
            )
            cv2.arrowedLine(court, points[-2], points[-1], base_color, 2, tipLength=0.28)
        return court

    def draw_movement_map(self, analytics_result: AnalyticsResult) -> np.ndarray:
        court = self._court_img.copy()
        zone_totals = self._zone_totals(analytics_result)
        if not zone_totals:
            self._draw_header(court, "Activity map unavailable", "Not enough stable track points for a zone summary.")
            return court

        masks = self._zone_masks(court.shape[:2])
        peak_seconds = max(zone_totals.values())
        for zone_name in self.ZONE_ORDER:
            seconds = zone_totals.get(zone_name, 0.0)
            if seconds <= 0:
                continue
            intensity = seconds / max(peak_seconds, 1e-6)
            color = self._occupancy_color(intensity)
            alpha = 0.18 + intensity * 0.42
            self._blend_mask(court, masks[zone_name], color, alpha)
            self._draw_zone_badge(court, zone_name, seconds, intensity)

        primary_zone, primary_seconds = max(zone_totals.items(), key=lambda item: item[1])
        self._draw_header(
            court,
            "BallShow Movement Map",
            f"Primary zone: {self.ZONE_LABELS[primary_zone]} · {primary_seconds:.1f}s",
        )
        return court

    @staticmethod
    def _trajectory_segment_color(
        base_color: tuple[int, int, int],
        point_idx: int,
        point_count: int,
        time_color: bool,
    ) -> tuple[int, int, int]:
        if not time_color:
            return base_color
        ratio = point_idx / max(point_count, 1)
        return (
            int(base_color[0] * (1 - ratio * 0.5)),
            int(base_color[1] * (1 - ratio * 0.3)),
            int(min(255, base_color[2] + 80 * ratio)),
        )

    def _zone_totals(self, analytics_result: AnalyticsResult) -> dict[str, float]:
        totals: dict[str, float] = {}
        for player_stats in analytics_result.player_stats:
            for zone_name, seconds in player_stats.zone_time_sec.items():
                totals[zone_name] = totals.get(zone_name, 0.0) + float(seconds)
        return totals

    def _zone_masks(self, shape: tuple[int, int]) -> dict[str, np.ndarray]:
        height, width = shape
        left_half = self._rect_mask(width, height, 0.0, 0.0, _HALF_COURT_X, FULL_COURT_WIDTH)
        left_midrange = self._rect_mask(width, height, 0.0, 0.0, _MIDRANGE_DEPTH, FULL_COURT_WIDTH)
        left_paint = self._rect_mask(
            width,
            height,
            0.0,
            _COURT_CENTER_Y - _PAINT_HALF_WIDTH,
            _PAINT_DEPTH,
            _COURT_CENTER_Y + _PAINT_HALF_WIDTH,
        )

        right_half = self._rect_mask(width, height, _HALF_COURT_X, 0.0, FULL_COURT_LENGTH, FULL_COURT_WIDTH)
        right_midrange = self._rect_mask(
            width,
            height,
            FULL_COURT_LENGTH - _MIDRANGE_DEPTH,
            0.0,
            FULL_COURT_LENGTH,
            FULL_COURT_WIDTH,
        )
        right_paint = self._rect_mask(
            width,
            height,
            FULL_COURT_LENGTH - _PAINT_DEPTH,
            _COURT_CENTER_Y - _PAINT_HALF_WIDTH,
            FULL_COURT_LENGTH,
            _COURT_CENTER_Y + _PAINT_HALF_WIDTH,
        )

        return {
            "L-perimeter": left_half & ~left_midrange,
            "L-midrange": left_midrange & ~left_paint,
            "L-paint": left_paint,
            "R-paint": right_paint,
            "R-midrange": right_midrange & ~right_paint,
            "R-perimeter": right_half & ~right_midrange,
        }

    def _rect_mask(
        self,
        width: int,
        height: int,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
    ) -> np.ndarray:
        mask = np.zeros((height, width), dtype=np.uint8)
        left, top = self._coord_to_px(x1, y1)
        right, bottom = self._coord_to_px(x2, y2)
        cv2.rectangle(mask, (left, top), (right, bottom), 255, cv2.FILLED)
        return mask.astype(bool)

    @staticmethod
    def _occupancy_color(intensity: float) -> tuple[int, int, int]:
        value = np.array([[int(32 + max(0.0, min(intensity, 1.0)) * 223)]], dtype=np.uint8)
        color = cv2.applyColorMap(value, cv2.COLORMAP_TURBO)[0, 0]
        return int(color[0]), int(color[1]), int(color[2])

    @staticmethod
    def _blend_mask(
        image: np.ndarray,
        mask: np.ndarray,
        color: tuple[int, int, int],
        alpha: float,
    ) -> None:
        color_array = np.array(color, dtype=np.float32)
        image[mask] = (
            image[mask].astype(np.float32) * (1.0 - alpha) + color_array * alpha
        ).astype(np.uint8)

    def _draw_zone_badge(
        self,
        court: np.ndarray,
        zone_name: str,
        seconds: float,
        intensity: float,
    ) -> None:
        anchor = self.ZONE_ANCHORS[zone_name]
        px, py = self._coord_to_px(*anchor)
        label = self.ZONE_LABELS[zone_name]
        value = f"{seconds:.1f}s"
        text_color = (25, 25, 25)
        accent_color = self._occupancy_color(intensity)
        cv2.rectangle(court, (px - 42, py - 18), (px + 42, py + 16), (255, 255, 255), cv2.FILLED)
        cv2.rectangle(court, (px - 42, py - 18), (px + 42, py + 16), accent_color, 1)
        cv2.putText(court, label, (px - 36, py - 3), cv2.FONT_HERSHEY_SIMPLEX, 0.38, text_color, 1, cv2.LINE_AA)
        cv2.putText(court, value, (px - 20, py + 11), cv2.FONT_HERSHEY_SIMPLEX, 0.42, accent_color, 1, cv2.LINE_AA)

    @staticmethod
    def _draw_header(court: np.ndarray, title: str, subtitle: str) -> None:
        cv2.putText(court, title, _TITLE_ORIGIN, cv2.FONT_HERSHEY_SIMPLEX, 0.60, (25, 25, 25), 2, cv2.LINE_AA)
        cv2.putText(
            court,
            subtitle,
            _SUBTITLE_ORIGIN,
            cv2.FONT_HERSHEY_SIMPLEX,
            0.46,
            (70, 70, 70),
            1,
            cv2.LINE_AA,
        )
