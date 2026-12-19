from __future__ import annotations

import cv2
import numpy as np

COLOR_DIST_THRESHOLD = 80
DISPLAY_DIST_THRESHOLD = 90
DISPLAY_TEAM_A_COLOR = (0, 215, 255)
DISPLAY_TEAM_B_COLOR = (255, 90, 90)


class TeamClassifier:
    """Classify teams by jersey color, while keeping display colors readable."""

    def __init__(self) -> None:
        self._team_colors: dict[str, np.ndarray | None] = {"A": None, "B": None}
        self._sample_count = {"A": 0, "B": 0}

    @property
    def team_a_bgr(self) -> tuple[int, int, int] | None:
        return self._hsv_to_bgr(self._team_colors["A"])

    @property
    def team_b_bgr(self) -> tuple[int, int, int] | None:
        return self._hsv_to_bgr(self._team_colors["B"])

    @property
    def display_team_a_bgr(self) -> tuple[int, int, int]:
        return self._resolve_display_colors()["A"]

    @property
    def display_team_b_bgr(self) -> tuple[int, int, int]:
        return self._resolve_display_colors()["B"]

    def classify(self, frame: np.ndarray, x1: int, y1: int, x2: int, y2: int) -> str:
        """Return 'A' or 'B' for a player bounding box."""
        roi = self._get_jersey_roi(frame, x1, y1, x2, y2)
        if roi is None or roi.size < 30:
            return "A"

        dominant = self._extract_dominant_color(roi)
        if dominant is None:
            return "A"

        if self._team_colors["A"] is None:
            self._team_colors["A"] = dominant
            self._sample_count["A"] = 1
            return "A"

        if self._team_colors["B"] is None:
            if self._hsv_distance(dominant, self._team_colors["A"]) >= COLOR_DIST_THRESHOLD:
                self._team_colors["B"] = dominant
                self._sample_count["B"] = 1
                return "B"
            self._update_team_color("A", dominant)
            return "A"

        dist_a = self._hsv_distance(dominant, self._team_colors["A"])
        dist_b = self._hsv_distance(dominant, self._team_colors["B"])
        team = "A" if dist_a <= dist_b else "B"
        self._update_team_color(team, dominant)
        return team

    def reset(self) -> None:
        self._team_colors = {"A": None, "B": None}
        self._sample_count = {"A": 0, "B": 0}

    def _update_team_color(self, team: str, dominant: np.ndarray) -> None:
        previous = self._team_colors[team]
        if previous is None:
            self._team_colors[team] = dominant
            self._sample_count[team] = 1
            return
        count = self._sample_count[team]
        alpha = min(0.05, 1.0 / (count + 1))
        self._team_colors[team] = (1.0 - alpha) * previous + alpha * dominant
        self._sample_count[team] = count + 1

    def _resolve_display_colors(self) -> dict[str, tuple[int, int, int]]:
        color_a = self._display_color_from_hsv(self._team_colors["A"]) or DISPLAY_TEAM_A_COLOR
        color_b = self._display_color_from_hsv(self._team_colors["B"]) or DISPLAY_TEAM_B_COLOR
        if self._team_colors["A"] is None or self._team_colors["B"] is None:
            return {"A": color_a, "B": color_b}
        if self._hsv_distance(self._team_colors["A"], self._team_colors["B"]) < DISPLAY_DIST_THRESHOLD:
            return {"A": DISPLAY_TEAM_A_COLOR, "B": DISPLAY_TEAM_B_COLOR}
        return {"A": color_a, "B": color_b}

    @staticmethod
    def _get_jersey_roi(frame: np.ndarray, x1: int, y1: int, x2: int, y2: int) -> np.ndarray | None:
        width = x2 - x1
        height = y2 - y1
        if width < 10 or height < 10:
            return None
        sx1 = max(0, int(x1 + width * 0.3))
        sx2 = min(frame.shape[1], int(x2 - width * 0.3))
        sy1 = max(0, int(y1 + height * 0.25))
        sy2 = min(frame.shape[0], int(y1 + height * 0.55))
        if sx2 <= sx1 or sy2 <= sy1:
            return None
        return frame[sy1:sy2, sx1:sx2]

    @staticmethod
    def _extract_dominant_color(roi: np.ndarray) -> np.ndarray | None:
        hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
        pixels = hsv.reshape(-1, 3).astype(np.float32)
        if len(pixels) < 10:
            return None
        criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 10, 1.0)
        _, labels, centers = cv2.kmeans(pixels, 2, None, criteria, 3, cv2.KMEANS_PP_CENTERS)
        counts = np.bincount(labels.flatten())
        return centers[int(np.argmax(counts))]

    @staticmethod
    def _display_color_from_hsv(hsv_color: np.ndarray | None) -> tuple[int, int, int] | None:
        if hsv_color is None:
            return None
        vivid = hsv_color.copy()
        vivid[1] = max(170.0, vivid[1])
        vivid[2] = max(220.0, vivid[2])
        return TeamClassifier._hsv_to_bgr(vivid)

    @staticmethod
    def _hsv_distance(color_a: np.ndarray | None, color_b: np.ndarray | None) -> float:
        if color_a is None or color_b is None:
            return 0.0
        return float(np.linalg.norm(color_a - color_b))

    @staticmethod
    def _hsv_to_bgr(hsv_color: np.ndarray | None) -> tuple[int, int, int] | None:
        if hsv_color is None:
            return None
        hsv = hsv_color.astype(np.uint8).reshape(1, 1, 3)
        bgr = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)[0, 0]
        return int(bgr[0]), int(bgr[1]), int(bgr[2])