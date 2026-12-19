"""本地 YOLO 篮球检测封装 — 基于 ultralytics YOLOv8.

使用 COCO 预训练模型检测 sports ball（class_id=32）。
支持降频调用：每 N 帧实际推理一次，中间帧复用上次结果。
"""

from __future__ import annotations

import logging

import numpy as np

logger = logging.getLogger(__name__)

# COCO 类别 ID
_SPORTS_BALL_CLASS = 32
_FALLBACK_CONFIDENCE_FLOOR = 0.12


class BallDetector:
    """本地 YOLO 篮球检测器。"""

    def __init__(
        self,
        model_path: str = "yolo26n.pt",
        confidence: float = 0.35,
        detect_every_n: int = 3,
    ) -> None:
        self._confidence = confidence
        self._detect_every_n = max(1, detect_every_n)
        self._frame_count = 0
        self._last_result: dict | None = None
        self._model = None

        try:
            from ultralytics import YOLO
            self._model = YOLO(model_path)
            logger.info("BallDetector 初始化成功: model=%s conf=%.2f every=%d",
                         model_path, confidence, detect_every_n)
        except Exception:
            logger.warning("BallDetector 初始化失败（ultralytics 不可用），篮球检测将不可用",
                            exc_info=True)

    @property
    def available(self) -> bool:
        return self._model is not None

    def _fallback_confidence(self) -> float:
        return round(max(_FALLBACK_CONFIDENCE_FLOOR, self._confidence * 0.65), 2)

    @staticmethod
    def _pick_best_ball(results, frame: np.ndarray) -> dict | None:
        if not results or not results[0].boxes:
            return None

        h, w = frame.shape[:2]
        best_ball = None
        best_conf = 0.0

        for box in results[0].boxes:
            cls_id = int(box.cls[0])
            if cls_id != _SPORTS_BALL_CLASS:
                continue
            conf = float(box.conf[0])
            if conf <= best_conf:
                continue

            best_conf = conf
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            best_ball = {
                "x": x1 / w,
                "y": y1 / h,
                "w": (x2 - x1) / w,
                "h": (y2 - y1) / h,
                "confidence": round(conf, 3),
            }

        return best_ball

    def _detect_once(self, frame: np.ndarray, confidence: float) -> dict | None:
        results = self._model(frame, conf=confidence, verbose=False)
        return self._pick_best_ball(results, frame)

    def detect(self, frame: np.ndarray) -> dict | None:
        """检测帧中的篮球，返回归一化 bbox 或 None。

        返回: {"x": float, "y": float, "w": float, "h": float} 归一化坐标
        """
        self._frame_count += 1

        # 降频：非检测帧返回缓存（第 1 帧检测，之后每 N 帧检测一次）
        if (self._frame_count - 1) % self._detect_every_n != 0:
            return self._last_result

        if self._model is None:
            return None

        try:
            best_ball = self._detect_once(frame, self._confidence)
            if best_ball is None and self._confidence > _FALLBACK_CONFIDENCE_FLOOR:
                best_ball = self._detect_once(frame, self._fallback_confidence())
            self._last_result = best_ball
            return best_ball

        except Exception:
            logger.warning("篮球检测推理失败", exc_info=True)
            return self._last_result

    def reset(self) -> None:
        """重置帧计数和缓存。"""
        self._frame_count = 0
        self._last_result = None


def create_ball_detector(
    confidence: float = 0.35,
    detect_every_n: int = 3,
    prefer_enhanced: bool = True,
) -> "BallDetector":
    """工厂函数：自动选择最佳篮球检测器。

    优先级:
    1. RoboflowBallDetector（双模型，ball+rim+shoot+made，需 ROBOFLOW_API_KEY）
    2. EnhancedBallDetector（背景减除+HSV，无需额外依赖）
    3. BallDetector（COCO YOLO，检测率极低，仅作最终 fallback）

    Args:
        confidence: 置信度阈值
        detect_every_n: 降频参数
        prefer_enhanced: Roboflow 不可用时优先使用增强检测器（默认 True）

    Returns:
        BallDetector 兼容接口的检测器实例
    """
    # 1. 优先尝试 Roboflow 双模型
    try:
        from app.training.ball_detector_roboflow import RoboflowBallDetector
        rf_detector = RoboflowBallDetector(
            confidence=confidence,
            detect_every_n=detect_every_n,
        )
        if rf_detector.available:
            logger.info("使用 RoboflowBallDetector（双模型 ball+rim+shoot+made）")
            return rf_detector
    except Exception:
        logger.debug("RoboflowBallDetector 加载失败，尝试其他检测器", exc_info=True)

    # 2. Fallback: EnhancedBallDetector
    if prefer_enhanced:
        from app.training.ball_detector_enhanced import EnhancedBallDetector
        logger.info("Roboflow 不可用，fallback 到 EnhancedBallDetector（背景减除+HSV）")
        return EnhancedBallDetector(detect_every_n=detect_every_n)

    # 3. 最终 fallback: COCO YOLO
    detector = BallDetector(confidence=confidence, detect_every_n=detect_every_n)
    if detector.available:
        return detector

    from app.training.ball_detector_enhanced import EnhancedBallDetector
    logger.info("YOLO 不可用，fallback 到 EnhancedBallDetector")
    return EnhancedBallDetector(detect_every_n=detect_every_n)
