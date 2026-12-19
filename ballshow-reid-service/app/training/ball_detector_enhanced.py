"""增强篮球检测 — 背景减除 + HSV + 运动追踪。

三重过滤策略:
1. 背景减除(MOG2): 只看运动区域，排除墙壁/装饰等静态橙色
2. HSV 颜色过滤: 在运动区域内找橙色
3. 运动追踪(卡尔曼/最近邻): 连续帧间追踪球，填补检测丢失帧
"""

from __future__ import annotations

import logging
from typing import Optional

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# HSV 范围
_ORANGE_LOWER = np.array([3, 40, 40])
_ORANGE_UPPER = np.array([25, 255, 255])

# 检测参数
_MIN_AREA = 80
_MAX_AREA_RATIO = 0.01   # 球面积不超过画面面积的 1%
_MIN_CIRCULARITY = 0.3
_TRACKING_DIST = 0.08    # 追踪距离阈值（归一化）
_MAX_LOST_FRAMES = 8     # 丢失超过此帧数放弃追踪
_TRACKED_SIZE_RATIO_MIN = 0.4
_TRACKED_SIZE_RATIO_MAX = 2.5
_STATIONARY_DISTANCE = 0.008
_MAX_STATIONARY_FRAMES = 5


class EnhancedBallDetector:
    """增强篮球检测器。"""

    def __init__(self, detect_every_n: int = 1) -> None:
        self._detect_every_n = max(1, detect_every_n)
        self._frame_count = 0
        self._bg_sub = cv2.createBackgroundSubtractorMOG2(
            history=120, varThreshold=40, detectShadows=False
        )
        self._kernel_open = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        self._kernel_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))

        # 追踪状态
        self._tracked_pos: Optional[tuple[float, float]] = None  # (cx, cy) 归一化
        self._tracked_size: float = 0.0  # 上次球面积
        self._lost_count: int = 0
        self._stationary_count: int = 0

        self._last_result: Optional[dict] = None

        logger.info("EnhancedBallDetector 初始化")

    @property
    def available(self) -> bool:
        return True

    def detect(self, frame: np.ndarray) -> Optional[dict]:
        self._frame_count += 1
        if (self._frame_count - 1) % self._detect_every_n != 0:
            return self._last_result

        h, w = frame.shape[:2]
        total_area = h * w

        # 1. 背景减除 → 前景 mask
        fg_mask = self._bg_sub.apply(frame, learningRate=0.02)
        # 二值化（MOG2 输出可能有灰度值）
        _, fg_mask = cv2.threshold(fg_mask, 200, 255, cv2.THRESH_BINARY)

        # 2. HSV 颜色 mask
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
        color_mask = cv2.inRange(hsv, _ORANGE_LOWER, _ORANGE_UPPER)

        # 3. 交集：只在运动区域中找橙色
        combined = cv2.bitwise_and(fg_mask, color_mask)

        # 形态学清理
        combined = cv2.morphologyEx(combined, cv2.MORPH_OPEN, self._kernel_open)
        combined = cv2.morphologyEx(combined, cv2.MORPH_CLOSE, self._kernel_close)

        # 4. 找轮廓
        contours, _ = cv2.findContours(combined, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        candidates = []
        for cnt in contours:
            area = cv2.contourArea(cnt)
            if area < _MIN_AREA or area > total_area * _MAX_AREA_RATIO:
                continue

            perimeter = cv2.arcLength(cnt, True)
            if perimeter == 0:
                continue

            circularity = 4 * np.pi * area / (perimeter * perimeter)
            if circularity < _MIN_CIRCULARITY:
                continue

            x_r, y_r, w_r, h_r = cv2.boundingRect(cnt)
            aspect = w_r / max(h_r, 1)
            if aspect < 0.4 or aspect > 2.5:
                continue

            cx = (x_r + w_r / 2) / w
            cy = (y_r + h_r / 2) / h

            candidates.append({
                "x": x_r / w, "y": y_r / h,
                "w": w_r / w, "h": h_r / h,
                "cx": cx, "cy": cy,
                "confidence": round(circularity, 3),
                "area": area,
            })

        # 5. 选择最佳候选（追踪优先）
        best = self._select_with_tracking(candidates)

        if best:
            if self._is_stationary_track(best):
                self._stationary_count += 1
            else:
                self._stationary_count = 0
            if self._stationary_count > _MAX_STATIONARY_FRAMES:
                self._tracked_pos = None
                self._tracked_size = 0.0
                self._last_result = None
                return None
            self._tracked_pos = (best["cx"], best["cy"])
            self._tracked_size = best["area"]
            self._lost_count = 0
            self._last_result = {
                "x": best["x"], "y": best["y"],
                "w": best["w"], "h": best["h"],
                "confidence": best["confidence"],
            }
        else:
            self._lost_count += 1
            if self._lost_count > _MAX_LOST_FRAMES:
                self._tracked_pos = None
                self._tracked_size = 0.0
                self._last_result = None
                self._stationary_count = 0
            # 短暂丢失时保持上次结果

        return self._last_result

    def _select_with_tracking(self, candidates: list[dict]) -> Optional[dict]:
        if not candidates:
            return None

        if self._tracked_pos is not None:
            # 找距离追踪位置最近的
            best = None
            best_dist = _TRACKING_DIST
            for c in candidates:
                if self._tracked_size > 0:
                    size_ratio = c["area"] / self._tracked_size
                    if (
                        size_ratio < _TRACKED_SIZE_RATIO_MIN
                        or size_ratio > _TRACKED_SIZE_RATIO_MAX
                    ):
                        continue
                dist = ((c["cx"] - self._tracked_pos[0])**2 +
                        (c["cy"] - self._tracked_pos[1])**2)**0.5
                if dist < best_dist:
                    best_dist = dist
                    best = c
            if best:
                return best

        # 无追踪目标或距离太远，选面积*圆形度最大的
        candidates.sort(key=lambda c: c["area"] * c["confidence"], reverse=True)
        return candidates[0]

    def reset(self) -> None:
        self._frame_count = 0
        self._tracked_pos = None
        self._tracked_size = 0.0
        self._lost_count = 0
        self._stationary_count = 0
        self._last_result = None

    def _is_stationary_track(self, candidate: dict) -> bool:
        if self._tracked_pos is None:
            return False
        dist = ((candidate["cx"] - self._tracked_pos[0])**2 +
                (candidate["cy"] - self._tracked_pos[1])**2)**0.5
        return dist <= _STATIONARY_DISTANCE
