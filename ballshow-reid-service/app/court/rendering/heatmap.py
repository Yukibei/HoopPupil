from __future__ import annotations

import cv2
import numpy as np
from scipy import stats

from app.court.rendering.court_template import (
    FREE_THROW_DIST,
    FULL_COURT_WIDTH,
    HOOP_Y,
    PAINT_WIDTH,
    RESTRICTED_RADIUS,
    THREE_POINT_RADIUS,
    draw_full_court_template,
)

# Full-court left-hoop position: x along court length, y along court width.
# Half-court had HOOP at (COURT_WIDTH/2, 1.575); in full-court the left hoop
# is at x=1.575 (from left baseline), y=FULL_COURT_WIDTH/2 (centred).
_FC_HOOP_X = HOOP_Y                   # 1.575 m from left baseline
_FC_HOOP_Y = FULL_COURT_WIDTH / 2     # 7.62 m  centre of court width


class ShotHeatmapGenerator:
    """Generate KDE heatmaps and zone charts on the court template."""

    def __init__(self) -> None:
        self._court_img, self._coord_to_px = draw_full_court_template()

    def generate_kde_heatmap(
        self,
        shot_positions: list[tuple[float, float]],
        shot_results: list[bool] | None = None,
        bandwidth: float = 0.18,
    ) -> np.ndarray:
        if len(shot_positions) < 2:
            return self._draw_scatter(shot_positions, shot_results)

        court = self._court_img.copy()
        px_positions = [self._coord_to_px(x, y) for x, y in shot_positions]
        xs = np.array([item[0] for item in px_positions], dtype=np.float32)
        ys = np.array([item[1] for item in px_positions], dtype=np.float32)
        try:
            kernel = stats.gaussian_kde(np.vstack([xs, ys]), bw_method=bandwidth)
        except np.linalg.LinAlgError:
            return self._draw_scatter(shot_positions, shot_results)

        height, width = court.shape[:2]
        grid_x, grid_y = np.mgrid[0:width:1, 0:height:1]
        positions = np.vstack([grid_x.ravel(), grid_y.ravel()])
        density = kernel(positions).reshape(grid_x.shape).T
        density = density - density.min()
        density = density / (density.max() + 1e-8)
        heatmap = cv2.applyColorMap((density * 255).astype(np.uint8), cv2.COLORMAP_HOT)
        mask = density > 0.05
        court[mask] = (court[mask] * 0.45 + heatmap[mask] * 0.55).astype(np.uint8)

        for idx, (px, py) in enumerate(px_positions):
            made = shot_results[idx] if shot_results and idx < len(shot_results) else None
            color = (0, 255, 0) if made else (0, 0, 255) if made is False else (255, 255, 255)
            cv2.circle(court, (px, py), 4, color, -1)
            cv2.circle(court, (px, py), 4, (220, 220, 220), 1)

        return court

    def generate_zone_chart(
        self,
        shot_positions: list[tuple[float, float]],
        shot_results: list[bool],
    ) -> np.ndarray:
        court = self._court_img.copy()
        zones = {
            "restricted": {"made": 0, "total": 0, "anchor": (_FC_HOOP_X + 0.5, _FC_HOOP_Y)},
            "paint": {"made": 0, "total": 0, "anchor": (_FC_HOOP_X + 3.4, _FC_HOOP_Y)},
            "mid_range": {"made": 0, "total": 0, "anchor": (_FC_HOOP_X + 5.2, _FC_HOOP_Y + 3.8)},
            "three_point": {"made": 0, "total": 0, "anchor": (_FC_HOOP_X + 8.9, _FC_HOOP_Y)},
            "corner_three": {"made": 0, "total": 0, "anchor": (_FC_HOOP_X + 1.0, _FC_HOOP_Y - 5.5)},
        }

        for (x, y), made in zip(shot_positions, shot_results):
            zone = self._classify_zone(x, y)
            zones[zone]["total"] += 1
            if made:
                zones[zone]["made"] += 1

        for zone in zones.values():
            if zone["total"] == 0:
                continue
            pct = zone["made"] / zone["total"] * 100
            color = (0, 200, 0) if pct >= 50 else (0, 200, 255) if pct >= 35 else (0, 0, 200)
            px, py = self._coord_to_px(*zone["anchor"])
            cv2.putText(court, f"{zone['made']}/{zone['total']}", (px - 28, py - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.52, color, 2)
            cv2.putText(court, f"{pct:.0f}%", (px - 18, py + 16), cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

        return court

    def _classify_zone(self, x: float, y: float) -> str:
        dist = float(np.hypot(x - _FC_HOOP_X, y - _FC_HOOP_Y))
        if dist < RESTRICTED_RADIUS:
            return "restricted"
        if abs(y - _FC_HOOP_Y) < PAINT_WIDTH / 2 and x - _FC_HOOP_X < FREE_THROW_DIST:
            return "paint"
        if x < _FC_HOOP_X + 2.0 and abs(y - _FC_HOOP_Y) > 4.6:
            return "corner_three"
        if dist < THREE_POINT_RADIUS:
            return "mid_range"
        return "three_point"

    def _draw_scatter(self, positions: list[tuple[float, float]], results: list[bool] | None) -> np.ndarray:
        court = self._court_img.copy()
        for idx, (x, y) in enumerate(positions):
            px, py = self._coord_to_px(x, y)
            made = results[idx] if results and idx < len(results) else None
            color = (0, 255, 0) if made else (0, 0, 255) if made is False else (0, 200, 255)
            cv2.circle(court, (px, py), 6, color, -1)
            cv2.circle(court, (px, py), 6, (220, 220, 220), 1)
        return court

