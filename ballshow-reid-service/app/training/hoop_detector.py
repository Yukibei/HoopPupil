"""篮筐检测与位置管理。

支持三种模式：
1. 手动校准：用户标注篮筐位置
2. Roboflow 自动检测：通过 BasketballDetector 的 rim 检测自动定位
3. 预留 YOLO 微调接口

自动检测使用 EMA 平滑避免逐帧抖动，连续 N 帧确认后锁定位置。
"""

from __future__ import annotations

import logging
from typing import Optional

logger = logging.getLogger(__name__)

# 篮筐默认尺寸（归一化），基于标准篮筐在手机竖屏画面中的典型比例
_DEFAULT_HOOP_WIDTH = 0.08
_DEFAULT_HOOP_HEIGHT = 0.04

# 自动检测参数
_AUTO_CONFIRM_FRAMES = 5     # 连续检测到 rim 的帧数才确认
_EMA_ALPHA = 0.3             # EMA 平滑系数（越小越稳定）
_MAX_LOST_FRAMES = 15        # 丢失超过此帧数则清除自动检测结果


class HoopDetector:
    """篮筐位置管理器。

    三种工作模式:
    - manual: 用户在训练开始前手动点击画面中的篮筐位置
    - auto: 通过 Roboflow rim 检测结果自动定位
    - none: 未设置

    坐标系: 归一化坐标，左上角 (0,0)，右下角 (1,1)。
    """

    def __init__(self) -> None:
        self._hoop_position: dict | None = None
        self._mode: str = "none"
        # 自动检测状态
        self._auto_ema_x: float = 0.0
        self._auto_ema_y: float = 0.0
        self._auto_ema_w: float = _DEFAULT_HOOP_WIDTH
        self._auto_ema_h: float = _DEFAULT_HOOP_HEIGHT
        self._auto_confirm_count: int = 0
        self._auto_lost_count: int = 0
        self._auto_initialized: bool = False

    @property
    def position(self) -> dict | None:
        """当前篮筐位置。

        Returns:
            {"x": float, "y": float, "w": float, "h": float} 归一化坐标，
            或 None（未设置）。
        """
        return self._hoop_position

    @property
    def available(self) -> bool:
        """篮筐位置是否可用。"""
        return self._hoop_position is not None

    @property
    def mode(self) -> str:
        """当前工作模式。"""
        return self._mode

    def set_manual_position(
        self,
        x: float,
        y: float,
        width: float = _DEFAULT_HOOP_WIDTH,
        height: float = _DEFAULT_HOOP_HEIGHT,
    ) -> None:
        """手动设置篮筐位置（归一化坐标）。

        Args:
            x: 篮筐左上角 x 坐标（归一化 0~1）
            y: 篮筐左上角 y 坐标（归一化 0~1）
            width: 篮筐宽度（归一化），默认 0.08
            height: 篮筐高度（归一化），默认 0.04

        Raises:
            ValueError: 坐标超出 [0, 1] 范围。
        """
        if not (0.0 <= x <= 1.0 and 0.0 <= y <= 1.0):
            raise ValueError(
                f"篮筐坐标必须在 [0, 1] 范围内，收到 x={x}, y={y}"
            )

        self._mode = "manual"
        self._hoop_position = {
            "x": float(x),
            "y": float(y),
            "w": float(max(0.01, min(width, 1.0))),
            "h": float(max(0.01, min(height, 1.0))),
        }
        logger.info(
            "篮筐位置已手动设置: x=%.3f y=%.3f w=%.3f h=%.3f",
            x, y, self._hoop_position["w"], self._hoop_position["h"],
        )

    def update_from_rim_detection(self, rim_detections: list) -> Optional[dict]:
        """从 Roboflow rim 检测结果更新篮筐位置。

        使用 EMA 平滑 + 连续帧确认机制：
        - 每帧用 rim 检测结果更新 EMA 位置
        - 连续 N 帧检测到 rim 后确认并锁定位置
        - 手动模式优先级高于自动模式，不会被覆盖

        Args:
            rim_detections: BasketballDetector 检测到的 rim Detection 列表

        Returns:
            确认后的篮筐位置 dict，或 None（未确认/手动模式不覆盖）
        """
        # 手动模式不被自动检测覆盖
        if self._mode == "manual":
            return self._hoop_position

        if not rim_detections:
            self._auto_lost_count += 1
            if self._auto_lost_count > _MAX_LOST_FRAMES:
                # 长时间丢失 rim，清除自动检测结果
                if self._mode == "auto":
                    logger.info("篮筐自动检测: rim 长时间丢失，清除位置")
                    self._hoop_position = None
                    self._mode = "none"
                self._auto_confirm_count = 0
                self._auto_initialized = False
            return self._hoop_position

        # 取置信度最高的 rim
        best_rim = max(rim_detections, key=lambda d: d.confidence)
        # Detection 的 x,y 是中心坐标（像素），需要归一化
        # 但 detect_full 返回的是像素坐标，这里需要归一化后的
        # 实际上 BasketballDetector 返回的 Detection 是像素坐标
        # 在 websocket_handler 中会传入 frame，我们需要 frame 尺寸
        # 但这里设计为接收已归一化的坐标，由调用方负责归一化
        rim_cx = best_rim.x
        rim_cy = best_rim.y
        rim_w = best_rim.width
        rim_h = best_rim.height

        self._auto_lost_count = 0

        # EMA 平滑
        if not self._auto_initialized:
            self._auto_ema_x = rim_cx
            self._auto_ema_y = rim_cy
            self._auto_ema_w = rim_w
            self._auto_ema_h = rim_h
            self._auto_initialized = True
        else:
            self._auto_ema_x = _EMA_ALPHA * rim_cx + (1 - _EMA_ALPHA) * self._auto_ema_x
            self._auto_ema_y = _EMA_ALPHA * rim_cy + (1 - _EMA_ALPHA) * self._auto_ema_y
            self._auto_ema_w = _EMA_ALPHA * rim_w + (1 - _EMA_ALPHA) * self._auto_ema_w
            self._auto_ema_h = _EMA_ALPHA * rim_h + (1 - _EMA_ALPHA) * self._auto_ema_h

        self._auto_confirm_count += 1

        if self._auto_confirm_count >= _AUTO_CONFIRM_FRAMES:
            # 确认位置：从中心坐标转为左上角坐标
            left_x = max(0.0, self._auto_ema_x - self._auto_ema_w / 2)
            top_y = max(0.0, self._auto_ema_y - self._auto_ema_h / 2)
            self._mode = "auto"
            self._hoop_position = {
                "x": round(left_x, 4),
                "y": round(top_y, 4),
                "w": round(max(0.01, self._auto_ema_w), 4),
                "h": round(max(0.01, self._auto_ema_h), 4),
            }
            if self._auto_confirm_count == _AUTO_CONFIRM_FRAMES:
                logger.info(
                    "篮筐自动检测确认: x=%.3f y=%.3f w=%.3f h=%.3f",
                    self._hoop_position["x"], self._hoop_position["y"],
                    self._hoop_position["w"], self._hoop_position["h"],
                )

        return self._hoop_position

    def detect_auto(self, frame) -> dict | None:
        """自动检测篮筐位置（预留接口，使用 update_from_rim_detection 替代）。

        Args:
            frame: 图像帧（numpy 数组）。

        Returns:
            检测到的篮筐 bbox 或 None。当前始终返回 None。
            请使用 update_from_rim_detection() 配合 RoboflowBallDetector。
        """
        logger.debug("请使用 update_from_rim_detection() 替代 detect_auto()")
        return None

    def reset(self) -> None:
        """重置篮筐位置和自动检测状态。"""
        self._hoop_position = None
        self._mode = "none"
        self._auto_ema_x = 0.0
        self._auto_ema_y = 0.0
        self._auto_ema_w = _DEFAULT_HOOP_WIDTH
        self._auto_ema_h = _DEFAULT_HOOP_HEIGHT
        self._auto_confirm_count = 0
        self._auto_lost_count = 0
        self._auto_initialized = False
        logger.info("篮筐位置已重置")
