"""互动训练命中判定。"""

from __future__ import annotations

import math

from app.training.schemas import TargetPoint, TrainingMode

_MIN_CONFIDENCE = 0.18


class CollisionDetector:
    """按训练模式对关键点和目标进行命中判定。"""

    @staticmethod
    def point_hits_target(
        px: float,
        py: float,
        target: TargetPoint,
        radius_scale: float = 1.0,
    ) -> bool:
        dist = math.hypot(px - target.x, py - target.y)
        return dist <= target.radius * radius_scale

    @staticmethod
    def bbox_hits_target(
        bbox: dict | None,
        target: TargetPoint,
        radius_scale: float = 1.2,
    ) -> bool:
        if bbox is None:
            return False
        cx = bbox["x"] + bbox["w"] / 2
        cy = bbox["y"] + bbox["h"] / 2
        dist = math.hypot(cx - target.x, cy - target.y)
        return dist <= target.radius * radius_scale

    @staticmethod
    def _build_keypoint_map(keypoints: list[dict]) -> dict[str, tuple[float, float, float]]:
        kp_map: dict[str, tuple[float, float, float]] = {}
        for keypoint in keypoints:
            name = keypoint.get("name", "")
            x = keypoint.get("x")
            y = keypoint.get("y")
            confidence = float(keypoint.get("confidence", 0.0))
            if name and x is not None and y is not None and confidence >= _MIN_CONFIDENCE:
                kp_map[name] = (float(x), float(y), confidence)
        return kp_map

    @staticmethod
    def _midpoint(
        kp_map: dict[str, tuple[float, float, float]],
        left_name: str,
        right_name: str,
    ) -> tuple[float, float, float] | None:
        left = kp_map.get(left_name)
        right = kp_map.get(right_name)
        if not left or not right:
            return None
        return (
            (left[0] + right[0]) / 2,
            (left[1] + right[1]) / 2,
            min(left[2], right[2]),
        )

    def _mode_points(
        self,
        mode: TrainingMode,
        kp_map: dict[str, tuple[float, float, float]],
    ) -> list[tuple[float, float, float]]:
        points: list[tuple[float, float, float]] = []

        left_wrist = kp_map.get("left_wrist")
        right_wrist = kp_map.get("right_wrist")
        left_elbow = kp_map.get("left_elbow")
        right_elbow = kp_map.get("right_elbow")
        shoulder_center = self._midpoint(kp_map, "left_shoulder", "right_shoulder")
        hip_center = self._midpoint(kp_map, "left_hip", "right_hip")

        if mode == TrainingMode.DRIBBLE_TOUCH:
            for point in (left_wrist, right_wrist, left_elbow, right_elbow):
                if point:
                    points.append(point)
            wrist_center = self._midpoint(kp_map, "left_wrist", "right_wrist")
            if wrist_center:
                points.append(wrist_center)
            return points

        if mode == TrainingMode.DEFENSE_SLIDE:
            for point in (shoulder_center, hip_center):
                if point:
                    points.append(point)
            if shoulder_center and hip_center:
                points.append((
                    (shoulder_center[0] + hip_center[0]) / 2,
                    (shoulder_center[1] + hip_center[1]) / 2,
                    min(shoulder_center[2], hip_center[2]),
                ))
            return points

        if mode == TrainingMode.SHOOTING_FORM:
            for point in (left_wrist, right_wrist):
                if point:
                    points.append(point)
            wrist_center = self._midpoint(kp_map, "left_wrist", "right_wrist")
            elbow_center = self._midpoint(kp_map, "left_elbow", "right_elbow")
            if wrist_center:
                points.append(wrist_center)
            if elbow_center:
                points.append(elbow_center)
            return points

        for point in kp_map.values():
            points.append(point)
        return points

    @staticmethod
    def _radius_scale_for_mode(mode: TrainingMode) -> float:
        if mode == TrainingMode.DEFENSE_SLIDE:
            return 1.35
        if mode == TrainingMode.SHOOTING_FORM:
            return 1.2
        return 1.15

    def check_hits(
        self,
        keypoints: list[dict],
        ball_bbox: dict | None,
        targets: list[TargetPoint],
        mode: TrainingMode,
    ) -> int | None:
        if not targets:
            return None

        kp_map = self._build_keypoint_map(keypoints)
        radius_scale = self._radius_scale_for_mode(mode)

        for target in targets:
            if mode in {TrainingMode.DRIBBLE_TOUCH, TrainingMode.SHOOTING_FORM}:
                if self.bbox_hits_target(ball_bbox, target, radius_scale=1.25):
                    return target.id

            for x, y, _confidence in self._mode_points(mode, kp_map):
                if self.point_hits_target(x, y, target, radius_scale=radius_scale):
                    return target.id

        return None
