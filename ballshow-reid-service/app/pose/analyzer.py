"""PoseAnalyzer —— 基于 MediaPipe Pose 的姿态估计。

职责：接收图片字节流，返回 17 个标准关键点的归一化坐标和置信度。

时间复杂度：O(1)（单张图片推理，MediaPipe 内部为固定计算量）
空间复杂度：O(1)（关键点数量恒定为 17）
"""

from __future__ import annotations

import logging
import os
from typing import TYPE_CHECKING

import numpy as np

from app.pose.schemas import (
    Keypoint,
    Keypoint3D,
    MEDIAPIPE_TO_STANDARD,
    PoseResult,
)

if TYPE_CHECKING:
    pass

logger = logging.getLogger(__name__)
_LANDMARK_CONFIDENCE_FALLBACK = 0.35

# MediaPipe 在 import 时可能因缺少依赖而失败，做 graceful 处理
_mp_pose = None
_mp_available = False

try:
    # MediaPipe 0.10.x 在部分 protobuf/upb 组合下会在 Pose() 构造阶段报错。
    # 先强制使用 Python protobuf 实现，优先保住服务可启动性。
    os.environ.setdefault("PROTOCOL_BUFFERS_PYTHON_IMPLEMENTATION", "python")
    import mediapipe as mp  # type: ignore[import-untyped]

    _mp_pose = mp.solutions.pose
    _mp_available = True
    logger.info("MediaPipe Pose loaded successfully")
except ImportError:
    logger.warning(
        "MediaPipe is unavailable; pose analysis disabled. "
        "Install it with `uv pip install mediapipe>=0.10.0`."
    )
except Exception:
    logger.warning("MediaPipe initialization failed; pose analysis disabled", exc_info=True)


def is_available() -> bool:
    """检查 MediaPipe 是否可用。"""
    return _mp_available


def _clamp_unit_confidence(value: object) -> float:
    try:
        numeric = float(value)
    except (TypeError, ValueError):
        return 0.0
    return float(np.clip(numeric, 0.0, 1.0))


def _resolve_landmark_confidence(landmark: object) -> float:
    visibility = _clamp_unit_confidence(getattr(landmark, "visibility", 0.0))
    if visibility > 0.0:
        return visibility

    presence = _clamp_unit_confidence(getattr(landmark, "presence", 0.0))
    if presence > 0.0:
        return presence

    return max(visibility, presence)


def _has_located_2d_keypoints(keypoints: list[Keypoint]) -> bool:
    return any((point.x > 0.0 or point.y > 0.0) for point in keypoints)


def _has_located_3d_keypoints(keypoints: list[Keypoint3D]) -> bool:
    return any((point.x > 0.0 or point.y > 0.0 or point.z != 0.0) for point in keypoints)


def _apply_all_zero_confidence_fallback(keypoints: list[Keypoint]) -> list[Keypoint]:
    if not keypoints or not _has_located_2d_keypoints(keypoints):
        return keypoints
    if any(point.confidence > 0.0 for point in keypoints):
        return keypoints

    logger.warning(
        "Pose landmarks resolved but confidence is all zero, applying fallback floor %.2f",
        _LANDMARK_CONFIDENCE_FALLBACK,
    )
    return [
        Keypoint(
            name=point.name,
            x=point.x,
            y=point.y,
            confidence=_LANDMARK_CONFIDENCE_FALLBACK,
        )
        for point in keypoints
    ]


def _apply_all_zero_confidence_fallback_3d(keypoints: list[Keypoint3D]) -> list[Keypoint3D]:
    if not keypoints or not _has_located_3d_keypoints(keypoints):
        return keypoints
    if any(point.confidence > 0.0 for point in keypoints):
        return keypoints

    logger.warning(
        "Pose 3D landmarks resolved but confidence is all zero, applying fallback floor %.2f",
        _LANDMARK_CONFIDENCE_FALLBACK,
    )
    return [
        Keypoint3D(
            name=point.name,
            x=point.x,
            y=point.y,
            z=point.z,
            confidence=_LANDMARK_CONFIDENCE_FALLBACK,
        )
        for point in keypoints
    ]


class PoseAnalyzer:
    """使用 MediaPipe Pose 进行姿态估计。

    生命周期：在应用启动时实例化一次，后续复用。
    线程安全：MediaPipe 的 Pose 实例非线程安全，
              但 FastAPI 的 async endpoint 在同一事件循环中顺序执行。
    """

    def __init__(
        self,
        static_image_mode: bool = True,
        model_complexity: int = 2,
        min_detection_confidence: float = 0.5,
        min_tracking_confidence: float = 0.5,
    ) -> None:
        if not _mp_available or _mp_pose is None:
            raise RuntimeError("MediaPipe is unavailable; cannot initialize PoseAnalyzer")

        try:
            self._pose = _mp_pose.Pose(
                static_image_mode=static_image_mode,
                model_complexity=model_complexity,
                min_detection_confidence=min_detection_confidence,
                min_tracking_confidence=min_tracking_confidence,
            )
        except Exception as exc:
            raise RuntimeError("MediaPipe Pose construction failed") from exc
        logger.info(
            "PoseAnalyzer initialized (static=%s, complexity=%d, min_det=%.2f, min_track=%.2f)",
            static_image_mode,
            model_complexity,
            min_detection_confidence,
            min_tracking_confidence,
        )

    def analyze(self, image_rgb: np.ndarray) -> PoseResult:
        """对单张 RGB 图片执行姿态估计。

        参数:
            image_rgb: numpy 数组，形状 (H, W, 3)，uint8，RGB 格式。

        返回:
            PoseResult，包含 17 个标准关键点。
            如果未检测到人体，关键点坐标和置信度均为 0。

        异常:
            RuntimeError: 当 MediaPipe 内部处理出错时抛出。
        """
        results = self._pose.process(image_rgb)

        if results.pose_landmarks is None:
            logger.debug("No human pose detected")
            return self._empty_result()

        landmarks = results.pose_landmarks.landmark
        keypoints: list[Keypoint] = []

        for name, mp_idx in MEDIAPIPE_TO_STANDARD:
            lm = landmarks[mp_idx]
            keypoints.append(
                Keypoint(
                    name=name,
                    x=float(np.clip(lm.x, 0.0, 1.0)),
                    y=float(np.clip(lm.y, 0.0, 1.0)),
                    confidence=_resolve_landmark_confidence(lm),
                )
            )

        return PoseResult(keypoints=_apply_all_zero_confidence_fallback(keypoints))

    def analyze_3d(self, image_rgb: np.ndarray) -> list[Keypoint3D]:
        """对单张 RGB 图片执行 3D 姿态估计。

        优先使用 MediaPipe 的 pose_world_landmarks（世界坐标系 3D 关键点），
        若 world_landmarks 不可用则回退到 pose_landmarks 并将 z 设为 0。

        参数:
            image_rgb: numpy 数组，形状 (H, W, 3)，uint8，RGB 格式。

        返回:
            17 个标准 3D 关键点列表。
            如果未检测到人体，坐标和置信度均为 0。

        时间复杂度: O(1)（单张图片推理）
        空间复杂度: O(1)（关键点数量恒定为 17）
        """
        results = self._pose.process(image_rgb)

        if results.pose_landmarks is None:
            logger.debug("No human pose detected in 3D analysis")
            return self._empty_3d_result()

        # 优先使用世界坐标系 3D 关键点
        world = results.pose_world_landmarks
        use_world = world is not None

        if use_world:
            source = world.landmark
            logger.debug("Using pose_world_landmarks for 3D analysis")
        else:
            source = results.pose_landmarks.landmark
            logger.debug("world_landmarks unavailable; falling back to pose_landmarks (z=0)")

        keypoints_3d: list[Keypoint3D] = []
        for name, mp_idx in MEDIAPIPE_TO_STANDARD:
            lm = source[mp_idx]
            keypoints_3d.append(
                Keypoint3D(
                    name=name,
                    x=float(lm.x),
                    y=float(lm.y),
                    z=float(lm.z) if use_world else 0.0,
                    confidence=_resolve_landmark_confidence(lm),
                )
            )

        return _apply_all_zero_confidence_fallback_3d(keypoints_3d)

    @staticmethod
    def _empty_3d_result() -> list[Keypoint3D]:
        """返回全零 3D 关键点结果。"""
        return [
            Keypoint3D(name=name, x=0.0, y=0.0, z=0.0, confidence=0.0)
            for name, _ in MEDIAPIPE_TO_STANDARD
        ]

    @staticmethod
    def _empty_result() -> PoseResult:
        """返回全零关键点结果，用于未检测到人体的情况。"""
        return PoseResult(
            keypoints=[
                Keypoint(name=name, x=0.0, y=0.0, confidence=0.0)
                for name, _ in MEDIAPIPE_TO_STANDARD
            ]
        )

    def close(self) -> None:
        """释放 MediaPipe 资源。"""
        self._pose.close()
        logger.info("PoseAnalyzer resources released")
