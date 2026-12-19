"""Roboflow 篮球检测适配器 — 训练模块专用。

复用 app.demo.scoring.detector.BasketballDetector（双模型方案），
对外暴露与 BallDetector 兼容的 detect() 接口，同时提供
detect_full() 返回 ball + rim + shoot + made 完整检测结果。

主模型 basketball-xil7x/1: human / ball / rim
辅助模型 basketball-w2xcw/1: shoot / made
"""

from __future__ import annotations

import logging
import os
from typing import Optional

import httpx
import numpy as np

from app.demo.scoring.detector import BasketballDetector, Detection, FrameDetections
from app.service_env import load_service_env

logger = logging.getLogger(__name__)

# 确保环境变量已加载
load_service_env()

_FALLBACK_CONFIDENCE_FLOOR = 0.12
_BALL_CONTINUITY_MAX_GAP_PX = 48.0
_BALL_CONTINUITY_CONF_TOLERANCE = 0.15
_RIM_ALIAS_CENTER_RATIO = 0.38
_RIM_ALIAS_STATIONARY_PX = 6.0
_RIM_ALIAS_STATIONARY_FRAMES = 2
_RIM_MEMORY_MAX_MISSING_FRAMES = 45
_HOSTED_FAILURES_BEFORE_FALLBACK = 3


class RoboflowBallDetector:
    """基于 Roboflow 双模型的篮球检测器，兼容 BallDetector 接口。"""

    def __init__(
        self,
        api_key: str | None = None,
        confidence: float = 0.3,
        detect_every_n: int = 2,
    ) -> None:
        self._detect_every_n = max(1, detect_every_n)
        self._frame_count = 0
        self._confidence = confidence
        self._last_ball_result: Optional[dict] = None
        self._last_full_result: Optional[FrameDetections] = None
        self._last_ball_center_px: tuple[float, float] | None = None
        self._last_rim_center_px: tuple[float, float] | None = None
        self._last_rim_size_px: tuple[float, float] | None = None
        self._frames_since_rim = 0
        self._rim_alias_streak = 0
        self._hosted_failure_count = 0
        self._hosted_disabled = False
        self._runtime_fallback_detector = None
        self._available = False

        resolved_key = api_key or os.getenv("ROBOFLOW_API_KEY", "")
        if not resolved_key:
            logger.warning("RoboflowBallDetector: ROBOFLOW_API_KEY 未设置，不可用")
            self._detector = None
            return

        try:
            self._detector = BasketballDetector(
                api_key=resolved_key,
                confidence=confidence,
            )
            self._available = True
            logger.info(
                "RoboflowBallDetector 初始化成功: conf=%.2f every=%d",
                confidence, detect_every_n,
            )
        except Exception:
            logger.warning(
                "RoboflowBallDetector 初始化失败，将 fallback 到其他检测器",
                exc_info=True,
            )
            self._detector = None

    @property
    def available(self) -> bool:
        return self._available

    def _fallback_confidence(self) -> float:
        return round(max(_FALLBACK_CONFIDENCE_FLOOR, self._confidence * 0.35), 2)

    def _detect_once(self, frame: np.ndarray, confidence: float) -> FrameDetections:
        return self._detector.detect_frame(frame, self._frame_count, confidence=confidence)

    def _build_runtime_fallback_detector(self):
        from app.training.ball_detector_enhanced import EnhancedBallDetector
        from app.training.ball_detector_hybrid import HybridBallDetector

        return [
            HybridBallDetector(detect_every_n=1),
            EnhancedBallDetector(detect_every_n=1),
        ]

    @staticmethod
    def _fallback_detectors(detector_or_detectors):
        if detector_or_detectors is None:
            return []
        if isinstance(detector_or_detectors, list):
            return detector_or_detectors
        return [detector_or_detectors]

    def _runtime_fallback(self, frame: np.ndarray) -> FrameDetections:
        if self._runtime_fallback_detector is None:
            self._runtime_fallback_detector = self._build_runtime_fallback_detector()
            logger.warning("RoboflowBallDetector 已切换到本地 Hybrid+Enhanced fallback")

        detections = FrameDetections(frame_idx=self._frame_count)
        for detector in self._fallback_detectors(self._runtime_fallback_detector):
            ball_bbox = detector.detect(frame)
            if ball_bbox is not None:
                detections.balls.append(self._to_pixel_detection(ball_bbox, frame))
        return detections

    @staticmethod
    def _to_pixel_detection(ball_bbox: dict, frame: np.ndarray) -> Detection:
        h, w = frame.shape[:2]
        width_px = float(ball_bbox["w"]) * w
        height_px = float(ball_bbox["h"]) * h
        center_x = (float(ball_bbox["x"]) + float(ball_bbox["w"]) / 2.0) * w
        center_y = (float(ball_bbox["y"]) + float(ball_bbox["h"]) / 2.0) * h
        return Detection(
            class_name="ball",
            confidence=float(ball_bbox.get("confidence", 0.0)),
            x=center_x,
            y=center_y,
            width=width_px,
            height=height_px,
        )

    @staticmethod
    def _http_status_code(exc: Exception) -> int | None:
        if not isinstance(exc, httpx.HTTPStatusError) or exc.response is None:
            return None
        return exc.response.status_code

    def _handle_hosted_failure(
        self,
        exc: Exception,
        frame: np.ndarray,
    ) -> Optional[FrameDetections]:
        self._hosted_failure_count += 1
        status_code = self._http_status_code(exc)
        should_fallback = (
            status_code == 403
            or self._hosted_failure_count >= _HOSTED_FAILURES_BEFORE_FALLBACK
        )
        logger.warning(
            "RoboflowBallDetector 推理失败: status=%s failures=%d fallback=%s",
            status_code,
            self._hosted_failure_count,
            should_fallback,
            exc_info=True,
        )
        if not should_fallback:
            return self._last_full_result

        self._hosted_disabled = True
        detections = self._runtime_fallback(frame)
        self._last_full_result = detections
        self._update_last_ball_result(detections, frame)
        return detections

    @staticmethod
    def _center_distance_px(
        first: tuple[float, float],
        second: tuple[float, float],
    ) -> float:
        return float(np.hypot(first[0] - second[0], first[1] - second[1]))

    def _previous_ball_center_px(self, frame: np.ndarray) -> tuple[float, float] | None:
        if self._last_ball_result is None:
            return self._last_ball_center_px
        h, w = frame.shape[:2]
        return (
            (float(self._last_ball_result["x"]) + float(self._last_ball_result["w"]) / 2.0) * w,
            (float(self._last_ball_result["y"]) + float(self._last_ball_result["h"]) / 2.0) * h,
        )

    def _select_best_ball_detection(
        self,
        detections: FrameDetections,
        frame: np.ndarray,
    ):
        if not detections.balls:
            return None

        candidates = [
            item for item in detections.balls
            if not self._looks_like_rim_alias(item, detections.rims)
        ]
        if not candidates:
            candidates = list(detections.balls)

        previous_center = self._previous_ball_center_px(frame)
        if previous_center is None:
            return max(candidates, key=lambda item: item.confidence)

        best_confidence = max(item.confidence for item in candidates)
        continuity_candidates = []
        for item in candidates:
            center = (float(item.x), float(item.y))
            gap = self._center_distance_px(center, previous_center)
            if gap <= _BALL_CONTINUITY_MAX_GAP_PX and item.confidence >= best_confidence - _BALL_CONTINUITY_CONF_TOLERANCE:
                continuity_candidates.append((gap, item))

        if continuity_candidates:
            continuity_candidates.sort(key=lambda pair: pair[0])
            return continuity_candidates[0][1]

        return max(candidates, key=lambda item: item.confidence)

    def _remember_rim(self, detections: FrameDetections) -> None:
        if detections.rims:
            strongest = max(detections.rims, key=lambda item: item.confidence)
            self._last_rim_center_px = (float(strongest.x), float(strongest.y))
            self._last_rim_size_px = (float(strongest.width), float(strongest.height))
            self._frames_since_rim = 0
            return
        if self._last_rim_center_px is not None:
            self._frames_since_rim += 1

    def _rim_references(self, rims: list) -> list[tuple[float, float, float, float]]:
        references = [
            (float(rim.x), float(rim.y), float(rim.width), float(rim.height))
            for rim in rims
        ]
        if references:
            return references
        if (
            self._last_rim_center_px is not None
            and self._last_rim_size_px is not None
            and self._frames_since_rim <= _RIM_MEMORY_MAX_MISSING_FRAMES
        ):
            return [(
                self._last_rim_center_px[0],
                self._last_rim_center_px[1],
                self._last_rim_size_px[0],
                self._last_rim_size_px[1],
            )]
        return []

    def _looks_like_rim_alias(self, ball, rims: list) -> bool:
        references = self._rim_references(rims)
        if not references:
            return False
        for rim_x, rim_y, rim_w, rim_h in references:
            dx = abs(float(ball.x) - rim_x)
            dy = abs(float(ball.y) - rim_y)
            max_dx = max(6.0, max(float(ball.width), rim_w) * _RIM_ALIAS_CENTER_RATIO)
            max_dy = max(6.0, max(float(ball.height), rim_h) * _RIM_ALIAS_CENTER_RATIO)
            if dx <= max_dx and dy <= max_dy:
                return True
        return False

    def _update_last_ball_result(self, detections: FrameDetections, frame: np.ndarray) -> None:
        self._remember_rim(detections)
        h, w = frame.shape[:2]
        best = self._select_best_ball_detection(detections, frame)
        if best is not None:
            center_px = (float(best.x), float(best.y))
            stationary = (
                self._last_ball_center_px is not None
                and self._center_distance_px(center_px, self._last_ball_center_px) <= _RIM_ALIAS_STATIONARY_PX
            )
            if self._looks_like_rim_alias(best, detections.rims) and stationary:
                self._rim_alias_streak += 1
            else:
                self._rim_alias_streak = 0

            if self._rim_alias_streak >= _RIM_ALIAS_STATIONARY_FRAMES:
                logger.debug(
                    "RoboflowBallDetector 忽略疑似 rim->ball 误判: center=(%.1f, %.1f) streak=%d",
                    center_px[0],
                    center_px[1],
                    self._rim_alias_streak,
                )
                self._last_ball_result = None
                self._last_ball_center_px = None
                return

            self._last_ball_center_px = center_px
            self._last_ball_result = {
                "x": max(0.0, best.x1 / w),
                "y": max(0.0, best.y1 / h),
                "w": best.width / w,
                "h": best.height / h,
                "confidence": round(best.confidence, 3),
            }
            return
        self._rim_alias_streak = 0
        self._last_ball_center_px = None
        self._last_ball_result = None

    def detect(self, frame: np.ndarray) -> Optional[dict]:
        """兼容 BallDetector.detect() 接口，返回篮球 bbox 或 None。

        Returns:
            {"x", "y", "w", "h", "confidence"} 归一化坐标，或 None
        """
        full = self.detect_full(frame)
        return self._last_ball_result

    def detect_full(self, frame: np.ndarray) -> Optional[FrameDetections]:
        """完整检测：返回 ball + rim + shoot + made。

        降频逻辑：非检测帧返回上一次缓存结果。

        Returns:
            FrameDetections 或 None（检测器不可用时）
        """
        if not self._available or self._detector is None:
            return None

        self._frame_count += 1

        # 降频：非检测帧返回缓存
        if (self._frame_count - 1) % self._detect_every_n != 0:
            return self._last_full_result

        if self._hosted_disabled:
            detections = self._runtime_fallback(frame)
            self._last_full_result = detections
            self._update_last_ball_result(detections, frame)
            return detections

        try:
            detections = self._detect_once(frame, self._confidence)
        except Exception as exc:
            return self._handle_hosted_failure(exc, frame)

        self._hosted_failure_count = 0

        if (
            self._confidence > _FALLBACK_CONFIDENCE_FLOOR
            and (not detections.balls or not detections.rims)
        ):
            fallback_confidence = self._fallback_confidence()
            try:
                fallback = self._detect_once(frame, fallback_confidence)
            except Exception as exc:
                return self._handle_hosted_failure(exc, frame)
            self._hosted_failure_count = 0
            fallback_has_more_signal = (
                len(fallback.rims) > len(detections.rims)
                or len(fallback.balls) > len(detections.balls)
                or (fallback.has_made and not detections.has_made)
            )
            if fallback_has_more_signal:
                logger.debug(
                    "RoboflowBallDetector 低阈值兜底生效: base=%.2f fallback=%.2f rims=%d->%d balls=%d->%d",
                    self._confidence,
                    fallback_confidence,
                    len(detections.rims),
                    len(fallback.rims),
                    len(detections.balls),
                    len(fallback.balls),
                )
                detections = fallback

        self._last_full_result = detections
        self._update_last_ball_result(detections, frame)

        return detections

    @property
    def last_full_result(self) -> Optional[FrameDetections]:
        """最近一次完整检测结果（只读）。"""
        return self._last_full_result

    @property
    def last_ball_result(self) -> Optional[dict]:
        """最近一次篮球 bbox 结果（只读）。"""
        return self._last_ball_result

    def reset(self) -> None:
        """重置帧计数和缓存。"""
        self._frame_count = 0
        self._last_ball_result = None
        self._last_full_result = None
        self._last_ball_center_px = None
        self._last_rim_center_px = None
        self._last_rim_size_px = None
        self._frames_since_rim = 0
        self._rim_alias_streak = 0
        self._hosted_failure_count = 0
        for detector in self._fallback_detectors(self._runtime_fallback_detector):
            detector.reset()
