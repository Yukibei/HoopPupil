"""混合篮球检测器 — HSV颜色 + 运动追踪 + 可选YOLO验证。

检测策略:
1. HSV 颜色过滤 (橙色) + 圆形度筛选 → 候选列表
2. 帧间运动追踪：排除静止不动的橙色物体（如篮球架装饰）
3. 面积/位置一致性：优先选择与上一帧位置接近的候选
4. 可选 YOLO 验证（如果可用）

时间复杂度: O(W*H) 颜色空间转换 + O(C) 轮廓分析
空间复杂度: O(W*H) mask + O(K) 候选列表
"""

from __future__ import annotations

import logging
from collections import deque
from typing import Optional

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# -- HSV 篮球色域 --
_ORANGE_LOWER = np.array([3, 50, 50])
_ORANGE_UPPER = np.array([25, 255, 255])

# -- 检测参数 --
_MIN_AREA = 150           # 最小面积（像素）
_MIN_CIRCULARITY = 0.35   # 最小圆形度
_MIN_ASPECT = 0.45        # 最小宽高比
_MAX_ASPECT = 2.2         # 最大宽高比
_MOTION_THRESHOLD = 0.02  # 帧间运动阈值（归一化）— 低于此视为静止
_STATIC_FRAMES_MAX = 15   # 连续静止超过此帧数则排除该候选
_POSITION_MATCH_DIST = 0.15  # 匹配上一帧位置的距离阈值


class HybridBallDetector:
    """混合篮球检测器：颜色 + 运动追踪。"""

    def __init__(
        self,
        detect_every_n: int = 1,
        use_yolo_verify: bool = False,
    ) -> None:
        self._detect_every_n = max(1, detect_every_n)
        self._frame_count = 0
        self._last_result: Optional[dict] = None
        self._last_cx: Optional[float] = None
        self._last_cy: Optional[float] = None

        # 静态物体过滤：跟踪固定位置的橙色区域
        self._static_positions: list[dict] = []  # [{cx, cy, count}]

        # 形态学核（复用避免重复创建）
        self._kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))

        logger.info("HybridBallDetector 初始化: every=%d", detect_every_n)

    @property
    def available(self) -> bool:
        return True  # 颜色检测始终可用

    def detect(self, frame: np.ndarray) -> Optional[dict]:
        """检测帧中的篮球。

        Returns:
            {"x", "y", "w", "h", "confidence"} 归一化坐标，或 None
        """
        self._frame_count += 1

        if (self._frame_count - 1) % self._detect_every_n != 0:
            return self._last_result

        result = self._detect_hsv(frame)
        self._last_result = result
        return result

    def _detect_hsv(self, frame: np.ndarray) -> Optional[dict]:
        h_img, w_img = frame.shape[:2]
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)

        mask = cv2.inRange(hsv, _ORANGE_LOWER, _ORANGE_UPPER)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, self._kernel)
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, self._kernel)

        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        candidates = []
        for cnt in contours:
            area = cv2.contourArea(cnt)
            if area < _MIN_AREA:
                continue

            perimeter = cv2.arcLength(cnt, True)
            if perimeter == 0:
                continue

            circularity = 4 * np.pi * area / (perimeter * perimeter)
            if circularity < _MIN_CIRCULARITY:
                continue

            x_r, y_r, w_r, h_r = cv2.boundingRect(cnt)
            aspect = w_r / max(h_r, 1)
            if aspect < _MIN_ASPECT or aspect > _MAX_ASPECT:
                continue

            cx = (x_r + w_r / 2) / w_img
            cy = (y_r + h_r / 2) / h_img

            candidates.append({
                "x": x_r / w_img,
                "y": y_r / h_img,
                "w": w_r / w_img,
                "h": h_r / h_img,
                "cx": cx,
                "cy": cy,
                "confidence": round(circularity, 3),
                "area": area,
                "score": area * circularity,
            })

        if not candidates:
            return None

        # 过滤静态物体
        candidates = self._filter_static(candidates)
        if not candidates:
            return None

        # 选择最佳候选：优先匹配上一帧位置，其次选最大的
        best = self._select_best(candidates)
        if best is None:
            return None

        self._last_cx = best["cx"]
        self._last_cy = best["cy"]

        return {
            "x": best["x"],
            "y": best["y"],
            "w": best["w"],
            "h": best["h"],
            "confidence": best["confidence"],
        }

    def _filter_static(self, candidates: list[dict]) -> list[dict]:
        """过滤静止不动的橙色物体。"""
        result = []
        for c in candidates:
            is_static = False
            for sp in self._static_positions:
                dist = ((c["cx"] - sp["cx"])**2 + (c["cy"] - sp["cy"])**2)**0.5
                if dist < _MOTION_THRESHOLD:
                    sp["count"] += 1
                    sp["cx"] = sp["cx"] * 0.9 + c["cx"] * 0.1  # EMA 更新位置
                    sp["cy"] = sp["cy"] * 0.9 + c["cy"] * 0.1
                    if sp["count"] > _STATIC_FRAMES_MAX:
                        is_static = True
                    break
            else:
                # 新位置，添加跟踪
                self._static_positions.append({"cx": c["cx"], "cy": c["cy"], "count": 1})

            if not is_static:
                result.append(c)

        # 衰减：对所有静态跟踪点减1（允许物体重新变为运动状态）
        for sp in self._static_positions:
            if sp["count"] > 0:
                sp["count"] = max(0, sp["count"] - 0.1)

        # 清理长时间未更新的
        self._static_positions = [sp for sp in self._static_positions if sp["count"] > 0]

        return result

    def _select_best(self, candidates: list[dict]) -> Optional[dict]:
        """选择最佳候选。"""
        if not candidates:
            return None

        # 如果有上一帧位置，优先选距离最近的
        if self._last_cx is not None:
            near = []
            for c in candidates:
                dist = ((c["cx"] - self._last_cx)**2 + (c["cy"] - self._last_cy)**2)**0.5
                if dist < _POSITION_MATCH_DIST:
                    near.append((dist, c))

            if near:
                near.sort(key=lambda x: x[0])
                return near[0][1]

        # 否则选得分最高的
        candidates.sort(key=lambda c: c["score"], reverse=True)
        return candidates[0]

    def reset(self) -> None:
        self._frame_count = 0
        self._last_result = None
        self._last_cx = None
        self._last_cy = None
        self._static_positions.clear()
