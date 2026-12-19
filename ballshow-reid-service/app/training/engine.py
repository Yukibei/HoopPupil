"""训练引擎 -- 互动训练核心状态机。

流程: start_session -> process_frame(循环) -> stop_session

投篮追踪: 当篮筐位置可用时，自动追踪投篮轨迹并判定进球/未进球。
"""

from __future__ import annotations

import logging
import time

import numpy as np

from app.training.collision import CollisionDetector
from app.training.court_aware import TrainingCourtAware
from app.training.hoop_detector import HoopDetector
from app.training.schemas import TargetPoint, TrainingMode, TrainingState
from app.training.scorer import Scorer
from app.training.shot_tracker import ShotTracker
from app.training.target import TargetGenerator
from app.training.biomechanics_realtime import extract_realtime_biomechanics

logger = logging.getLogger(__name__)

_SPOT_SHOOTING_BASE_SCORE = 15
_SPOT_SHOOTING_COMBO_BONUS = 3
_FREE_THROW_BASE_SCORE = 20
_MIN_VALID_PROJECTED_HOOP_Y = 0.02
_MAX_TRACKING_HOOP_JUMP = 0.12


def _is_valid_projected_hoop(hoop_position: dict | None) -> bool:
    if hoop_position is None:
        return False
    y = float(hoop_position.get("y", 0.0))
    h = float(hoop_position.get("h", 0.0))
    return y >= _MIN_VALID_PROJECTED_HOOP_Y and y + h <= 1.0


def _has_large_hoop_jump(previous_hoop: dict | None, current_hoop: dict | None) -> bool:
    if previous_hoop is None or current_hoop is None:
        return False
    prev_cx = float(previous_hoop["x"]) + float(previous_hoop.get("w", 0.08)) / 2
    prev_cy = float(previous_hoop["y"]) + float(previous_hoop.get("h", 0.04)) / 2
    curr_cx = float(current_hoop["x"]) + float(current_hoop.get("w", 0.08)) / 2
    curr_cy = float(current_hoop["y"]) + float(current_hoop.get("h", 0.04)) / 2
    return float(np.hypot(curr_cx - prev_cx, curr_cy - prev_cy)) > _MAX_TRACKING_HOOP_JUMP


class TrainingEngine:
    """互动训练引擎（每个 WebSocket 连接一个实例）。"""

    def __init__(self) -> None:
        self._target_gen = TargetGenerator()
        self._collision = CollisionDetector()
        self._scorer = Scorer()
        self._state = TrainingState()
        self._start_time: float = 0.0
        # 投篮追踪
        self._shot_tracker = ShotTracker()
        self._hoop_detector = HoopDetector()
        # 球场感知
        self._court_aware = TrainingCourtAware()

    @property
    def state(self) -> TrainingState:
        return self._state

    def start_session(self, mode: TrainingMode, difficulty: int = 1) -> TrainingState:
        """开始训练会话。"""
        self._shot_tracker.reset()
        self._hoop_detector.reset()
        self._state = TrainingState(
            mode=mode,
            difficulty=max(1, min(3, difficulty)),
            is_running=True,
        )
        targets = self._target_gen.generate(mode, difficulty)
        self._state.current_targets = targets
        self._state.targets_total = len(targets)
        self._start_time = time.time()
        logger.info("训练会话启动: mode=%s difficulty=%d targets=%d",
                     mode.value, difficulty, len(targets))
        return self._state

    def process_frame(
        self,
        keypoints: list[dict],
        ball_bbox: dict | None,
        frame: np.ndarray | None = None,
        frame_time_sec: float | None = None,
    ) -> tuple[TrainingState, int | None, str | None, dict | None, dict | None]:
        """处理一帧。

        Args:
            keypoints: 关键点列表
            ball_bbox: 球检测 bbox 或 None
            frame: 原始视频帧（用于球场校准），可选
            frame_time_sec: 当前视频帧时间（秒），用于投篮追踪/球场记录

        Returns:
            (更新后的状态, 命中目标ID 或 None, 投篮结果 或 None,
             生物力学指标 dict 或 None, 球场位置 dict 或 None)
        """
        if not self._state.is_running:
            return self._state, None, None, None, None

        self._state.elapsed_sec = time.time() - self._start_time

        # 移除超时目标
        now = time.time()
        tracking_now = frame_time_sec if frame_time_sec is not None else now
        expired_ids = {
            t.id for t in self._state.current_targets
            if now - t.created_at > t.timeout_sec
        }
        if expired_ids:
            self._state.current_targets = [
                t for t in self._state.current_targets if t.id not in expired_ids
            ]
            self._state.combo = 0  # 超时归零combo

        # 碰撞检测
        hit_id = self._collision.check_hits(
            keypoints,
            ball_bbox,
            self._state.current_targets,
            self._state.mode,
        )

        if hit_id is not None:
            # 移除命中的目标
            self._state.current_targets = [
                t for t in self._state.current_targets if t.id != hit_id
            ]
            # 计分
            self._state.combo += 1
            self._state.max_combo = max(self._state.max_combo, self._state.combo)
            self._state.targets_hit += 1
            score = self._scorer.calculate_hit_score(self._state.combo)
            bonus = self._scorer.combo_bonus(self._state.combo)
            self._state.score += score + bonus

            # 补充新目标
            if self._state.mode != TrainingMode.FREE_PRACTICE:
                new_target = self._target_gen.generate_single(
                    self._state.mode, self._state.difficulty,
                )
                self._state.current_targets.append(new_target)
                self._state.targets_total += 1

        # 补充目标（如果全部消失了）
        if (not self._state.current_targets
                and self._state.mode != TrainingMode.FREE_PRACTICE):
            new_targets = self._target_gen.generate(
                self._state.mode, self._state.difficulty,
            )
            self._state.current_targets = new_targets
            self._state.targets_total += len(new_targets)

        if self._state.court_aware_enabled and frame is not None:
            self._court_aware.prepare_frame(frame)

        # 投篮追踪
        shot_result = None
        previous_hoop_position = self._state.hoop_position
        hoop_position = self._hoop_detector.position or previous_hoop_position
        projected_hoop_position: dict | None = None
        if (
            self._hoop_detector.position is None
            and self._state.court_aware_enabled
            and frame is not None
        ):
            projected_hoop_position = self._court_aware.project_hoop_position(frame)
            if not _is_valid_projected_hoop(projected_hoop_position):
                projected_hoop_position = None
            hoop_position = projected_hoop_position or hoop_position
        hoop_jump_detected = _has_large_hoop_jump(previous_hoop_position, hoop_position)
        if hoop_position is not None:
            if hoop_jump_detected:
                self._shot_tracker.reset()
            else:
                shot_result = self._shot_tracker.update(
                    ball_bbox,
                    hoop_position,
                    tracking_now,
                )
                if shot_result is not None:
                    self._apply_shot_result(shot_result)
        else:
            self._shot_tracker.reset()
        # 同步篮筐位置到 state
        self._state.hoop_position = self._hoop_detector.position or projected_hoop_position or previous_hoop_position

        # 球场感知: 当启用且有原始帧时，映射投篮位置到球场坐标
        court_position: dict | None = None
        if self._state.court_aware_enabled and frame is not None:
            court_record = self._court_aware.process_frame(
                frame, keypoints, shot_result, ball_bbox, tracking_now,
            )
            # 补充弧高信息
            if court_record is not None:
                attempt = self._shot_tracker.last_attempt
                if attempt is not None:
                    court_record["arc_height"] = round(attempt.arc_height, 4)
                court_position = court_record
            # 同步校准状态
            self._state.court_calibrated = self._court_aware.is_calibrated

        # 实时生物力学计算（仅在开启时执行，< 1ms 纯数学运算）
        biomechanics_dict: dict | None = None
        if self._state.biomechanics_enabled and keypoints:
            bio = extract_realtime_biomechanics(keypoints)
            biomechanics_dict = bio.to_dict()

        return self._state, hit_id, shot_result, biomechanics_dict, court_position

    def stop_session(self) -> dict:
        """结束训练，返回统计摘要。"""
        self._state.is_running = False
        accuracy = (
            self._state.targets_hit / max(self._state.targets_total, 1)
        )
        summary = {
            "mode": self._state.mode.value,
            "score": self._state.score,
            "max_combo": self._state.max_combo,
            "targets_hit": self._state.targets_hit,
            "targets_total": self._state.targets_total,
            "accuracy": round(accuracy * 100, 1),
            "duration_sec": round(self._state.elapsed_sec, 1),
        }
        # 附加投篮统计（仅在有数据时）
        shot_stats = self._shot_tracker.stats
        if shot_stats.total_shots > 0:
            summary["shot_stats"] = shot_stats.to_dict()
        # 附加球场感知投篮地图（仅在有数据时，结束时附带完整记录）
        if self._state.court_aware_enabled and self._court_aware.shot_count > 0:
            summary["shot_map"] = self._court_aware.to_summary(include_shots=True)
        logger.info("训练会话结束: %s", summary)
        return summary

    # -- 投篮追踪相关方法 --

    def set_hoop_position(self, x: float, y: float) -> None:
        """设置篮筐位置（手动校准模式）。

        由 WebSocket 处理层在收到前端校准消息时调用。

        Args:
            x: 篮筐中心 x 坐标（归一化 0~1）
            y: 篮筐中心 y 坐标（归一化 0~1）
        """
        # 将中心坐标转换为左上角坐标
        from app.training.hoop_detector import _DEFAULT_HOOP_WIDTH, _DEFAULT_HOOP_HEIGHT
        left_x = max(0.0, x - _DEFAULT_HOOP_WIDTH / 2)
        top_y = max(0.0, y - _DEFAULT_HOOP_HEIGHT / 2)
        self._hoop_detector.set_manual_position(left_x, top_y)
        self._state.hoop_position = self._hoop_detector.position
        # 重置追踪器状态（篮筐位置变化后需重新开始追踪）
        self._shot_tracker.reset()

    def get_shot_stats(self) -> dict:
        """获取当前投篮统计。

        Returns:
            {"total_shots", "makes", "misses", "streak",
             "max_streak", "shot_pct"}
        """
        return self._shot_tracker.stats.to_dict()

    @property
    def hoop_available(self) -> bool:
        """篮筐位置是否已设置。"""
        return self._hoop_detector.available

    @property
    def hoop_position(self) -> dict | None:
        """当前篮筐位置（公开只读）。"""
        return self._hoop_detector.position

    @property
    def shot_phase(self) -> str:
        """当前投篮阶段值（公开只读）。"""
        return self._shot_tracker.phase.value

    @property
    def last_shot_attempt(self):
        """上一次投篮尝试记录（公开只读）。"""
        return self._shot_tracker.last_attempt

    # -- Roboflow 增强方法 --

    def update_hoop_from_rim(self, normalized_rims: list) -> dict | None:
        """通过 Roboflow rim 检测结果自动更新篮筐位置。

        由 WebSocket 处理层在检测到 rim 时调用。

        Args:
            normalized_rims: 归一化的 rim 检测列表

        Returns:
            确认后的篮筐位置 dict，或 None
        """
        result = self._hoop_detector.update_from_rim_detection(normalized_rims)
        if result is not None:
            self._state.hoop_position = result
        return result

    def report_made_signal(self, now: float | None = None) -> str | None:
        """外部模型检测到 made 信号时调用。

        Args:
            now: 当前时间戳

        Returns:
            "make" 如果确认进球，None 如果冷却期或无效
        """
        result = self._shot_tracker.report_made_signal(now)
        if result is not None:
            self._apply_shot_result(result)
        return result

    def _apply_shot_result(self, result: str) -> None:
        self._state.last_shot_result = result
        self._state.shot_stats = self._shot_tracker.stats.to_dict()

        if self._state.mode == TrainingMode.SPOT_SHOOTING:
            self._state.targets_total += 1
            if result == "make":
                self._state.combo += 1
                self._state.max_combo = max(self._state.max_combo, self._state.combo)
                self._state.targets_hit += 1
                self._state.score += (
                    _SPOT_SHOOTING_BASE_SCORE
                    + max(0, self._state.combo - 1) * _SPOT_SHOOTING_COMBO_BONUS
                )
            else:
                self._state.combo = 0
            return

        if self._state.mode == TrainingMode.FREE_THROW:
            self._state.targets_total += 1
            if result == "make":
                self._state.combo += 1
                self._state.max_combo = max(self._state.max_combo, self._state.combo)
                self._state.targets_hit += 1
                self._state.score += _FREE_THROW_BASE_SCORE
            else:
                self._state.combo = 0

    # -- 实时生物力学开关 --

    def set_biomechanics_enabled(self, enabled: bool) -> None:
        """启用/禁用实时生物力学指标推送。

        由 WebSocket 处理层在收到前端 set_biomechanics 消息时调用。

        Args:
            enabled: True 开启力学推送，False 关闭
        """
        self._state.biomechanics_enabled = bool(enabled)
        logger.info("生物力学推送: %s", "开启" if enabled else "关闭")

    # -- 球场感知相关方法 --

    def set_court_aware_enabled(self, enabled: bool) -> None:
        """启用/禁用球场感知模块。

        仅在 spot_shooting / free_throw 模式下有意义。

        Args:
            enabled: True 开启球场感知，False 关闭
        """
        self._state.court_aware_enabled = bool(enabled)
        if enabled:
            self._court_aware.reset()
        logger.info("球场感知: %s", "开启" if enabled else "关闭")

    @property
    def court_aware(self) -> TrainingCourtAware:
        """球场感知引擎实例（公开只读）。"""
        return self._court_aware
