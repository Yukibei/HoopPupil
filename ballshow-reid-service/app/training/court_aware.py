"""训练场景球场感知模块。

将 CourtCalibrator / ShotTracker 串联为实时管线，
输出每次投篮在球场真实坐标上的位置。

管线: 摄像头帧 -> 球场校准 -> 投篮判定 -> 脚底定位 -> 坐标映射 -> 累积记录

时间复杂度: process_frame() O(1)（不含校准帧），校准帧 O(K)。
空间复杂度: O(S) S=投篮记录条数。
"""

from __future__ import annotations

import logging
import math
import time
from typing import Optional

import cv2
import numpy as np

from app.court.calibrator import CourtCalibrator
from app.court.rendering.court_template import (
    FREE_THROW_DIST,
    FULL_COURT_WIDTH,
    HOOP_Y,
    PAINT_WIDTH,
    RESTRICTED_RADIUS,
    THREE_POINT_RADIUS,
)
from app.court.support.court_keypoints import FULL_COURT_KEYPOINTS
from app.court.rendering.heatmap import ShotHeatmapGenerator
from app.training.hoop_detector import _DEFAULT_HOOP_HEIGHT, _DEFAULT_HOOP_WIDTH

logger = logging.getLogger(__name__)

# 全场坐标系左篮筐位置 (米): x=底线方向, y=边线方向
_HOOP_X = HOOP_Y                   # 1.575 m
_HOOP_Y = FULL_COURT_WIDTH / 2     # 7.62 m

# NBA 底角三分: 距边线约 0.91m
_CORNER_SIDELINE = 0.91
_CORNER_X_MAX = _HOOP_X + FREE_THROW_DIST

# 关键点置信度阈值
_KP_CONF_THRESH = 0.3
_RIM_KEYPOINT_IDS = {"left": 6, "right": 26}
_PROJECTED_HOOP_EMA_ALPHA = 0.35
_PROJECTED_HOOP_MAX_MISSING_FRAMES = 12


class TrainingCourtAware:
    """训练球场感知引擎。一次训练 session 对应一个实例。"""

    def __init__(self, calibrator: Optional[CourtCalibrator] = None) -> None:
        self._calibrator = calibrator or CourtCalibrator()
        self._is_calibrated: bool = False
        self._calibration_frame_count: int = 0
        self._calibrate_every_n: int = 30   # 每 30 帧重新校准（适应手机晃动）
        self._shot_log: list[dict] = []
        self._calibration_prepared: bool = False
        self._projected_hoop_position: dict | None = None
        self._projected_half_side: str | None = None
        self._projected_missing_frames: int = 0

    # -- 公开属性 --

    @property
    def is_calibrated(self) -> bool:
        """球场是否已成功校准。"""
        return self._is_calibrated

    @property
    def shot_log(self) -> list[dict]:
        """所有投篮记录（只读副本）。"""
        return list(self._shot_log)

    @property
    def shot_count(self) -> int:
        return len(self._shot_log)

    @property
    def made_count(self) -> int:
        return sum(1 for s in self._shot_log if s["make"])

    def prepare_frame(self, frame: np.ndarray) -> bool:
        """在投篮判定前先刷新校准状态。"""
        self._calibration_prepared = True
        return self._try_calibrate(frame)

    def project_hoop_position(self, frame: np.ndarray) -> Optional[dict]:
        """基于当前 homography 反投影可见篮筐位置。"""
        if not self._is_calibrated:
            self._clear_projected_hoop()
            return None
        projected = self._project_visible_rim_center(frame)
        if projected is None:
            return self._hold_projected_hoop()
        side, center = projected
        h, w = frame.shape[:2]
        left_x = max(0.0, center[0] / w - _DEFAULT_HOOP_WIDTH / 2)
        top_y = max(0.0, center[1] / h - _DEFAULT_HOOP_HEIGHT / 2)
        target = {
            "x": round(left_x, 4),
            "y": round(top_y, 4),
            "w": _DEFAULT_HOOP_WIDTH,
            "h": _DEFAULT_HOOP_HEIGHT,
        }
        self._projected_half_side = side
        self._projected_missing_frames = 0
        if self._projected_hoop_position is None:
            self._projected_hoop_position = target
            return dict(target)

        alpha = _PROJECTED_HOOP_EMA_ALPHA
        self._projected_hoop_position = {
            "x": round(alpha * target["x"] + (1 - alpha) * self._projected_hoop_position["x"], 4),
            "y": round(alpha * target["y"] + (1 - alpha) * self._projected_hoop_position["y"], 4),
            "w": _DEFAULT_HOOP_WIDTH,
            "h": _DEFAULT_HOOP_HEIGHT,
        }
        return dict(self._projected_hoop_position)

    # -- 核心处理 --

    def process_frame(
        self,
        frame: np.ndarray,
        keypoints: list[dict],
        shot_result: Optional[str],
        ball_bbox: Optional[dict],
        now: Optional[float] = None,
    ) -> Optional[dict]:
        """处理一帧，有投篮结果时返回带球场坐标的记录。

        Args:
            frame: 原始视频帧 (BGR)，用于球场校准
            keypoints: [{name, x, y, confidence}]  归一化 [0,1]
            shot_result: "make" / "miss" / None
            ball_bbox: {x, y, w, h} 归一化，可为 None
            now: 时间戳
        Returns:
            {court_x, court_y, make, zone, arc_height, timestamp} 或 None
        """
        if now is None:
            now = time.time()

        if self._calibration_prepared:
            self._calibration_prepared = False
        else:
            self._try_calibrate(frame)

        if shot_result is None:
            return None

        if not self._is_calibrated:
            logger.debug("投篮 %s 但球场未校准，跳过坐标映射", shot_result)
            return None

        # 2. 提取脚底点（归一化坐标）
        foot = self._get_shooter_foot_point(keypoints)
        if foot is None and ball_bbox is not None:
            foot = (ball_bbox["x"] + ball_bbox["w"] / 2,
                    ball_bbox["y"] + ball_bbox["h"])
            logger.debug("脚底点不可用，使用球底部中点 (%.3f, %.3f)", *foot)

        if foot is None:
            logger.debug("投篮 %s 但无法定位投篮位置，跳过", shot_result)
            return None

        # 3. 归一化 -> 像素 -> 球场坐标 (米)
        h, w = frame.shape[:2]
        try:
            court_x, court_y = self._calibrator.transform_point(
                foot[0] * w, foot[1] * h,
            )
        except RuntimeError:
            logger.warning("坐标映射失败，校准器可能已失效")
            return None

        # 4. 区域分类 + 记录
        zone = self._classify_zone_by_distance(court_x, court_y)
        record = {
            "court_x": round(court_x, 3),
            "court_y": round(court_y, 3),
            "make": shot_result == "make",
            "zone": zone,
            "arc_height": 0.0,
            "timestamp": now,
        }
        self._shot_log.append(record)
        logger.info(
            "投篮记录: %s (%.2f,%.2f)m zone=%s 累积=%d",
            shot_result, court_x, court_y, zone, len(self._shot_log),
        )
        return record

    # -- 校准 --

    def _try_calibrate(self, frame: np.ndarray) -> bool:
        """每 N 帧自动校准，失败不清除旧结果。"""
        self._calibration_frame_count += 1
        if self._calibration_frame_count % self._calibrate_every_n != 1:
            return self._is_calibrated
        try:
            result = self._calibrator.calibrate_auto(frame)
            self._is_calibrated = self._calibrator.is_calibrated
            if result.success:
                logger.debug(
                    "球场校准成功 (帧%d) inlier=%.2f reproj=%.1f",
                    self._calibration_frame_count,
                    result.inlier_ratio,
                    result.reprojection_error or -1,
                )
        except Exception:
            logger.debug("球场校准异常（保留旧结果）", exc_info=True)
        return self._is_calibrated

    def _project_visible_rim_center(
        self,
        frame: np.ndarray,
    ) -> Optional[tuple[str, tuple[float, float]]]:
        homography = getattr(self._calibrator, "_homography", None)
        if homography is None:
            return None
        try:
            inverse = np.linalg.inv(homography)
        except np.linalg.LinAlgError:
            return None

        h, w = frame.shape[:2]
        locked_side = getattr(self._calibrator, "_locked_half_side", None)
        preferred_side = self._projected_half_side or locked_side
        sides = [preferred_side] if preferred_side in _RIM_KEYPOINT_IDS else ["left", "right"]

        best: tuple[float, str, float, float] | None = None
        margin_x = w * 0.2
        margin_y = h * 0.2
        for side in sides:
            court_x, court_y = FULL_COURT_KEYPOINTS[_RIM_KEYPOINT_IDS[side]]
            rim_point = np.float32([[[court_x, court_y]]])
            rim_image = cv2.perspectiveTransform(rim_point, inverse)[0, 0]
            if not np.isfinite(rim_image).all():
                continue

            x_img = float(rim_image[0])
            y_img = float(rim_image[1])
            if not (-margin_x <= x_img <= w + margin_x and -margin_y <= y_img <= h + margin_y):
                continue

            edge_distance = x_img if side == "left" else (w - x_img)
            edge_score = 1.0 - min(max(edge_distance, 0.0), float(w)) / max(float(w), 1.0)
            vertical_score = max(0.0, 1.0 - abs(y_img - h * 0.45) / max(h * 0.55, 1.0))
            score = edge_score * 0.8 + vertical_score * 0.2
            if best is None or score > best[0]:
                best = (score, side, x_img, y_img)

        if best is None:
            return None
        return best[1], (best[2], best[3])

    def _hold_projected_hoop(self) -> Optional[dict]:
        if self._projected_hoop_position is None:
            return None
        self._projected_missing_frames += 1
        if self._projected_missing_frames > _PROJECTED_HOOP_MAX_MISSING_FRAMES:
            self._clear_projected_hoop()
            return None
        return dict(self._projected_hoop_position)

    def _clear_projected_hoop(self) -> None:
        self._projected_hoop_position = None
        self._projected_half_side = None
        self._projected_missing_frames = 0

    # -- 脚底定位 --

    def _get_shooter_foot_point(
        self, keypoints: list[dict],
    ) -> Optional[tuple[float, float]]:
        """提取 ankle 中点，fallback 到 hip 中点。O(N)"""
        if not keypoints:
            return None
        kp_map = {kp.get("name", ""): kp for kp in keypoints if kp.get("name")}

        pt = self._midpoint(kp_map.get("left_ankle"), kp_map.get("right_ankle"))
        if pt is not None:
            return pt

        pt = self._midpoint(kp_map.get("left_hip"), kp_map.get("right_hip"))
        if pt is not None:
            logger.debug("ankle 不可用，使用 hip 中点")
        return pt

    @staticmethod
    def _midpoint(kp_a: Optional[dict], kp_b: Optional[dict]) -> Optional[tuple[float, float]]:
        """两关键点中点（置信度过滤）。"""
        if kp_a is None or kp_b is None:
            return None
        if (float(kp_a.get("confidence", 0)) < _KP_CONF_THRESH
                or float(kp_b.get("confidence", 0)) < _KP_CONF_THRESH):
            return None
        return ((float(kp_a["x"]) + float(kp_b["x"])) / 2,
                (float(kp_a["y"]) + float(kp_b["y"])) / 2)

    # -- 区域分类（真实距离） --

    @staticmethod
    def _classify_zone_by_distance(court_x: float, court_y: float) -> str:
        """根据到篮筐的欧氏距离分类投篮区域 (米)。

        restricted < 1.22m | paint < 5.79m (矩形内) |
        mid_range < 7.24m | corner_three >= 7.24m 且边线 < 0.91m | three_point
        """
        dist = math.hypot(court_x - _HOOP_X, court_y - _HOOP_Y)

        if dist < RESTRICTED_RADIUS:
            return "restricted"

        in_paint = (abs(court_y - _HOOP_Y) < PAINT_WIDTH / 2
                    and court_x - _HOOP_X < FREE_THROW_DIST)
        if in_paint and dist < FREE_THROW_DIST:
            return "paint"

        sideline_dist = min(court_y, FULL_COURT_WIDTH - court_y)
        if (dist >= THREE_POINT_RADIUS
                and sideline_dist < _CORNER_SIDELINE
                and court_x < _CORNER_X_MAX):
            return "corner_three"

        if dist < THREE_POINT_RADIUS:
            return "mid_range"

        return "three_point"

    # -- 热力图 & 统计 --

    def generate_heatmap(
        self, heatmap_generator: Optional[ShotHeatmapGenerator] = None,
    ) -> Optional[np.ndarray]:
        """用累积记录生成 KDE 热力图。不足 2 条时返回 None。"""
        if len(self._shot_log) < 2:
            return None
        gen = heatmap_generator or ShotHeatmapGenerator()
        positions = [(s["court_x"], s["court_y"]) for s in self._shot_log]
        results = [s["make"] for s in self._shot_log]
        return gen.generate_kde_heatmap(positions, results)

    def get_zone_stats(self) -> dict[str, dict]:
        """按区域统计命中率。O(S)"""
        zones: dict[str, dict] = {}
        for shot in self._shot_log:
            z = shot["zone"]
            if z not in zones:
                zones[z] = {"total": 0, "made": 0}
            zones[z]["total"] += 1
            if shot["make"]:
                zones[z]["made"] += 1
        for z in zones:
            t = zones[z]["total"]
            zones[z]["pct"] = round(zones[z]["made"] / t * 100, 1) if t else 0.0
        return zones

    def to_summary(self, include_shots: bool = False, max_shots: int = 50) -> dict:
        """导出投篮地图摘要。

        Args:
            include_shots: 是否包含完整投篮记录列表（默认 False，WebSocket 推送时建议关闭）
            max_shots: 包含记录时的最大条数上限，防止数据量过大导致推送超时

        Returns:
            统计摘要 dict，含 shot_count/made_count/shot_pct/zone_stats，
            可选 shots 列表（最近 max_shots 条）
        """
        total = len(self._shot_log)
        made = sum(1 for s in self._shot_log if s["make"])
        result = {
            "shot_count": total,
            "made_count": made,
            "shot_pct": round(made / max(1, total) * 100, 1),
            "zone_stats": self.get_zone_stats(),
        }
        if include_shots:
            # 返回最近 max_shots 条，按时间倒序
            result["shots"] = list(self._shot_log[-max_shots:])
        return result

    def reset(self) -> None:
        """重置所有状态。"""
        self._is_calibrated = False
        self._calibration_frame_count = 0
        self._shot_log.clear()
        self._calibration_prepared = False
        self._clear_projected_hoop()
