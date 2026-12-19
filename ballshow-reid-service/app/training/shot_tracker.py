"""投篮追踪状态机 -- 通过球轨迹判定进球/未进球。

状态流转:
  IDLE -> BALL_RISING -> BALL_PEAK -> BALL_DESCENDING -> RESULT -> IDLE

时间复杂度: update() 每帧 O(1)。
空间复杂度: 轨迹缓冲 O(N)，N 为单次投篮帧数（超时 3 秒内）。
"""

from __future__ import annotations

import logging
import time
from typing import Optional

from app.training.schemas import ShotAttempt, ShotPhase, ShotStats

logger = logging.getLogger(__name__)


class ShotTracker:
    """投篮追踪状态机。

    每帧调用 update(ball_bbox, hoop_position)，
    当产生投篮结果时返回 "make"/"miss"，否则返回 None。
    """

    # -- 可调参数（归一化坐标系，y 向下为正）--
    RISING_THRESHOLD = 0.02       # 球上升阈值
    PEAK_STALL_FRAMES = 3        # 连续 N 帧不上升视为到顶
    DESCENDING_THRESHOLD = 0.02  # 球下降阈值
    HOOP_PROXIMITY_X = 0.08      # 球心距篮筐中心的水平阈值
    HOOP_PROXIMITY_Y = 0.12      # 球心距篮筐中心的垂直阈值
    HOOP_PASS_THROUGH_Y = 0.03   # 穿筐 y 差阈值
    HOOP_PEAK_CLEARANCE_Y = 0.10  # 顶点至少高过篮筐的阈值
    SHOT_TIMEOUT_SEC = 3.0       # 单次投篮超时
    MIN_ARC_HEIGHT = 0.13        # 最小弧高（过滤运球误判）
    IDLE_COOLDOWN_SEC = 0.5      # 结果后冷却

    def __init__(self) -> None:
        self._phase = ShotPhase.IDLE
        self._current_attempt: Optional[ShotAttempt] = None
        self._last_attempt: Optional[ShotAttempt] = None
        self._stats = ShotStats()
        self._last_result_time: float = float("-inf")
        self._prev_ball_x: Optional[float] = None
        self._prev_ball_y: Optional[float] = None
        self._stall_count: int = 0
        self._desc_min_y: Optional[float] = None

    # -- 公开属性 --

    @property
    def phase(self) -> ShotPhase:
        return self._phase

    @property
    def stats(self) -> ShotStats:
        return self._stats

    @property
    def current_attempt(self) -> Optional[ShotAttempt]:
        return self._current_attempt

    @property
    def last_attempt(self) -> Optional[ShotAttempt]:
        """上一次完成的投篮（含 result、arc_height）。"""
        return self._last_attempt

    # -- 核心方法 --

    def update(
        self,
        ball_bbox: dict | None,
        hoop_position: dict | None,
        now: float | None = None,
    ) -> Optional[str]:
        """处理一帧，返回 "make"/"miss"/None。"""
        if now is None:
            now = time.time()
        if ball_bbox is None:
            return self._handle_no_ball(now)

        cx, cy = _ball_center(ball_bbox)
        handler = {
            ShotPhase.IDLE: self._handle_idle,
            ShotPhase.BALL_RISING: self._handle_rising,
            ShotPhase.BALL_PEAK: self._handle_peak,
            ShotPhase.BALL_DESCENDING: self._handle_descending,
        }.get(self._phase)
        return handler(cx, cy, hoop_position, now) if handler else None

    def reset(self) -> None:
        """重置追踪状态（保留统计数据）。"""
        self._phase = ShotPhase.IDLE
        self._current_attempt = None
        self._prev_ball_x = None
        self._prev_ball_y = None
        self._stall_count = 0
        self._desc_min_y = None

    def reset_all(self) -> None:
        """完全重置，包括统计数据。"""
        self.reset()
        self._stats = ShotStats()
        self._last_result_time = float("-inf")
        self._last_attempt = None

    def report_made_signal(self, now: float | None = None) -> Optional[str]:
        """外部模型（如 Roboflow）检测到进球信号时调用。

        当辅助模型检测到 made 类别时，直接确认为进球。
        与轨迹追踪形成双重确认：任一路径触发即可记录。

        Args:
            now: 当前时间戳，None 则自动获取

        Returns:
            "make" 如果确认进球，None 如果处于冷却期
        """
        if now is None:
            now = time.time()

        # 冷却期内不重复计分
        if now - self._last_result_time < self.IDLE_COOLDOWN_SEC:
            return None

        logger.info("Roboflow made 信号触发进球确认")
        return self._finalize("make", now)

    # -- 状态处理 --

    def _handle_no_ball(self, now: float) -> Optional[str]:
        """球丢失：追踪中且超时则判 miss。"""
        if self._phase != ShotPhase.IDLE and self._check_timeout(now):
            return self._finalize_or_discard_miss(now)
        return None

    def _handle_idle(
        self, cx: float, cy: float, _hoop: dict | None, now: float,
    ) -> Optional[str]:
        """检测球是否开始上升。"""
        if now - self._last_result_time < self.IDLE_COOLDOWN_SEC:
            self._remember_ball(cx, cy)
            return None
        if self._prev_ball_x is not None and self._prev_ball_y is not None:
            if self._prev_ball_y - cy > self.RISING_THRESHOLD:
                release_point = {"x": self._prev_ball_x, "y": self._prev_ball_y}
                self._phase = ShotPhase.BALL_RISING
                self._current_attempt = ShotAttempt(
                    start_time=now,
                    release_point=release_point,
                    peak_point={"x": cx, "y": cy},
                    trajectory=[
                        {"x": release_point["x"], "y": release_point["y"], "t": now},
                        {"x": cx, "y": cy, "t": now},
                    ],
                )
                self._current_attempt.arc_height = release_point["y"] - cy
                self._stall_count = 0
                logger.debug("IDLE -> RISING 出手=(%.3f,%.3f)", cx, cy)
        self._remember_ball(cx, cy)
        return None

    def _handle_rising(
        self, cx: float, cy: float, _hoop: dict | None, now: float,
    ) -> Optional[str]:
        """追踪上升轨迹，检测顶点。"""
        if self._check_timeout(now):
            return self._finalize_or_discard_miss(now)
        self._current_attempt.trajectory.append({"x": cx, "y": cy, "t": now})
        self._update_peak_point(cx, cy)
        if self._prev_ball_y is not None:
            if self._prev_ball_y - cy <= 0:
                self._stall_count += 1
                if self._stall_count >= self.PEAK_STALL_FRAMES:
                    self._phase = ShotPhase.BALL_PEAK
                    logger.debug(
                        "RISING -> PEAK 弧高=%.3f",
                        self._current_attempt.arc_height,
                    )
            else:
                self._stall_count = 0
        self._remember_ball(cx, cy)
        return None

    def _handle_peak(
        self, cx: float, cy: float, hoop: dict | None, now: float,
    ) -> Optional[str]:
        """确认顶点，弧高不足则放弃，否则转入下降。"""
        if self._check_timeout(now):
            return self._finalize_or_discard_miss(now)
        self._current_attempt.trajectory.append({"x": cx, "y": cy, "t": now})
        self._update_peak_point(cx, cy)
        peak_point = self._current_attempt.peak_point
        if hoop is not None and peak_point is not None:
            hoop_cy = hoop["y"] + hoop.get("h", 0.04) / 2
            if peak_point["y"] >= hoop_cy - self.HOOP_PEAK_CLEARANCE_Y:
                logger.debug("PEAK -> IDLE 顶点未高过篮筐")
                self._to_idle()
                self._remember_ball(cx, cy)
                return None
        if self._current_attempt.arc_height < self.MIN_ARC_HEIGHT:
            logger.debug("PEAK -> IDLE 弧高不足，判为运球")
            self._to_idle()
            self._remember_ball(cx, cy)
            return None
        if peak_point is not None and cy - peak_point["y"] > self.DESCENDING_THRESHOLD:
            self._phase = ShotPhase.BALL_DESCENDING
            self._desc_min_y = peak_point["y"]
            if hoop is not None:
                self._current_attempt.distance_zone = _classify_distance_zone(
                    self._current_attempt.release_point,
                    hoop,
                )
            logger.debug("PEAK -> DESCENDING")
        self._remember_ball(cx, cy)
        return None

    def _handle_descending(
        self, cx: float, cy: float, hoop: dict | None, now: float,
    ) -> Optional[str]:
        """检测球是否穿过篮筐区域。"""
        if self._check_timeout(now):
            return self._finalize_or_discard_miss(now)
        self._current_attempt.trajectory.append({"x": cx, "y": cy, "t": now})
        if hoop is None:
            self._prev_ball_y = cy
            return None

        hoop_cx = hoop["x"] + hoop.get("w", 0.08) / 2
        hoop_cy = hoop["y"] + hoop.get("h", 0.04) / 2
        x_near = abs(cx - hoop_cx) < self.HOOP_PROXIMITY_X

        if x_near:
            if self._desc_min_y is None or cy < self._desc_min_y:
                self._desc_min_y = cy
            above = self._desc_min_y is not None and self._desc_min_y < hoop_cy
            below = cy > hoop_cy + self.HOOP_PASS_THROUGH_Y
            if above and below:
                logger.debug("DESCENDING -> MAKE")
                return self._finalize("make", now)

        if not x_near and cy > hoop_cy + self.HOOP_PROXIMITY_Y:
            logger.debug("DESCENDING -> MISS（远离篮筐）")
            return self._finalize_or_discard_miss(now)

        self._remember_ball(cx, cy)
        return None

    # -- 内部辅助 --

    def _check_timeout(self, now: float) -> bool:
        if self._current_attempt is None:
            return False
        return now - self._current_attempt.start_time > self.SHOT_TIMEOUT_SEC

    def _is_valid_miss_attempt(self) -> bool:
        if self._current_attempt is None:
            return False
        if self._current_attempt.peak_point is None:
            return False
        return self._current_attempt.arc_height >= self.MIN_ARC_HEIGHT

    def _finalize_or_discard_miss(self, now: float) -> Optional[str]:
        if not self._is_valid_miss_attempt():
            logger.debug(
                "丢弃无效 miss: phase=%s arc_height=%.3f peak=%s",
                self._phase.value,
                self._current_attempt.arc_height if self._current_attempt else 0.0,
                self._current_attempt.peak_point if self._current_attempt else None,
            )
            self._to_idle()
            return None
        return self._finalize("miss", now)

    def _finalize(self, result: str, now: float) -> str:
        """确认结果，更新统计，回到 IDLE。"""
        if self._current_attempt is not None:
            self._current_attempt.result = result
            self._last_attempt = self._current_attempt
        if result == "make":
            self._stats.record_make()
        else:
            self._stats.record_miss()
        self._last_result_time = now
        logger.info(
            "投篮: %s | %d/%d (%.1f%%) 连续%d",
            result, self._stats.makes, self._stats.total_shots,
            self._stats.shot_pct, self._stats.streak,
        )
        self._to_idle()
        return result

    def _to_idle(self) -> None:
        self._phase = ShotPhase.IDLE
        self._current_attempt = None
        self._stall_count = 0
        self._desc_min_y = None

    def _remember_ball(self, cx: float, cy: float) -> None:
        self._prev_ball_x = cx
        self._prev_ball_y = cy

    def _update_peak_point(self, cx: float, cy: float) -> None:
        if self._current_attempt is None or self._current_attempt.release_point is None:
            return
        peak_point = self._current_attempt.peak_point
        if peak_point is None or cy < peak_point["y"]:
            self._current_attempt.peak_point = {"x": cx, "y": cy}
            peak_point = self._current_attempt.peak_point
        self._current_attempt.arc_height = (
            self._current_attempt.release_point["y"] - peak_point["y"]
        )


# -- 模块级工具函数 --

def _ball_center(bbox: dict) -> tuple[float, float]:
    """从 bbox 提取球心坐标。"""
    return (bbox["x"] + bbox["w"] / 2, bbox["y"] + bbox["h"] / 2)


def _classify_distance_zone(release: dict, hoop: dict) -> str:
    """根据出手点与篮筐的水平距离分类。

    close_range < 0.15 | mid_range < 0.30 | three_point >= 0.30
    """
    hoop_cx = hoop["x"] + hoop.get("w", 0.08) / 2
    dx = abs(release["x"] - hoop_cx)
    if dx < 0.15:
        return "close_range"
    if dx < 0.30:
        return "mid_range"
    return "three_point"
