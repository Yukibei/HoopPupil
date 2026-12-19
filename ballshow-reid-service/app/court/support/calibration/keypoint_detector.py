from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
from ultralytics import YOLO


@dataclass(frozen=True)
class CourtKeypointPrediction:
    points: list[tuple[float, float, float]]

    @property
    def visible_points(self) -> list[tuple[float, float]]:
        return [(x, y) for x, y, conf in self.points if conf > 0.0]

    @property
    def visible_indexed_points(self) -> list[tuple[int, float, float]]:
        """Return visible keypoints with their index preserved: [(id, x, y)]."""
        return [
            (i, x, y) for i, (x, y, conf) in enumerate(self.points) if conf > 0.0
        ]


class CourtKeypointDetector:
    def __init__(
        self,
        model_path: str | Path,
        conf_threshold: float = 0.25,
    ) -> None:
        self.model_path = Path(model_path)
        if not self.model_path.exists():
            raise FileNotFoundError(f"Court keypoint model not found: {self.model_path}")
        self.model = YOLO(str(self.model_path))
        self.conf_threshold = conf_threshold

    def predict(self, frame: np.ndarray) -> CourtKeypointPrediction | None:
        results = self.model.predict(frame, verbose=False, conf=self.conf_threshold)
        if not results:
            return None
        result = results[0]
        if result.keypoints is None or len(result.keypoints.data) == 0:
            return None

        keypoint_data = result.keypoints.data[0].detach().cpu().numpy()
        if keypoint_data.ndim != 2 or keypoint_data.shape[1] < 2:
            return None

        points: list[tuple[float, float, float]] = []
        for row in keypoint_data:
            x = float(row[0])
            y = float(row[1])
            conf = float(row[2]) if row.shape[0] > 2 else 1.0
            if conf < self.conf_threshold:
                conf = 0.0
            points.append((x, y, conf))
        return CourtKeypointPrediction(points=points)
