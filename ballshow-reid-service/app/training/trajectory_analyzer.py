"""基于轨迹分析的投篮计数器 — 后处理方式。

与 ShotTracker 的逐帧状态机不同，这个模块在整段视频/回合结束后，
对球的完整轨迹进行后处理分析，识别投篮事件并判定结果。

适用场景: 视频回放分析、训练回合统计
优势: 对检测帧缺失有极高容忍度

检测算法:
1. 平滑 y 坐标序列（中值滤波去噪）
2. 寻找显著的 "上升-顶点-下降" 弧
3. 用时间间隔去重（同一次投篮可能产生多个弧）
4. 用弧的落点(下降终止点)与篮筐区域的关系判定 make/miss
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field

import numpy as np

logger = logging.getLogger(__name__)

# -- 参数 --
_MIN_ARC_HEIGHT = 0.15        # 最小弧高（过滤运球/传球）
_MIN_SHOT_INTERVAL_SEC = 1.5  # 两次投篮最小间隔
_SMOOTH_WINDOW = 5            # 中值滤波窗口
_HOOP_Y_RANGE = 0.08          # 篮筐 y 范围（落点需在此范围内）


@dataclass
class ShotEvent:
    """单次投篮事件。"""
    start_frame: int = 0
    peak_frame: int = 0
    end_frame: int = 0
    start_time: float = 0.0
    peak_time: float = 0.0
    end_time: float = 0.0
    arc_height: float = 0.0      # 归一化弧高
    release_y: float = 0.0       # 出手 y
    peak_y: float = 0.0          # 顶点 y
    end_y: float = 0.0           # 落点 y
    end_x: float = 0.0           # 落点 x
    peak_x: float = 0.0          # 顶点 x
    release_x: float = 0.0       # 出手 x
    result: str = ""             # "make" / "miss" / "unknown"


@dataclass
class TrajectoryAnalysisResult:
    """轨迹分析结果。"""
    total_shots: int = 0
    makes: int = 0
    misses: int = 0
    unknown: int = 0
    shots: list[ShotEvent] = field(default_factory=list)
    estimated_hoop_x: float = 0.0
    estimated_hoop_y: float = 0.0


class TrajectoryAnalyzer:
    """基于完整轨迹的投篮分析器。"""

    def __init__(
        self,
        min_arc_height: float = _MIN_ARC_HEIGHT,
        min_shot_interval: float = _MIN_SHOT_INTERVAL_SEC,
    ) -> None:
        self._min_arc = min_arc_height
        self._min_interval = min_shot_interval

    def analyze(
        self,
        positions: list[dict],
        fps: float,
        total_frames: int = 0,
    ) -> TrajectoryAnalysisResult:
        """分析完整轨迹序列。

        Args:
            positions: [{"frame": int, "cx": float, "cy": float}]
            fps: 视频帧率
            total_frames: 视频总帧数（用于检测丢失检测间隙）

        Returns:
            TrajectoryAnalysisResult
        """
        if len(positions) < 10:
            return TrajectoryAnalysisResult()

        # 1. 平滑 y 坐标
        frames = np.array([p["frame"] for p in positions])
        xs = np.array([p["cx"] for p in positions])
        ys = np.array([p["cy"] for p in positions])
        ys_smooth = self._median_filter(ys, _SMOOTH_WINDOW)

        # 构建帧号到位置的映射（用于检测间隙）
        frame_to_pos = {p["frame"]: (p["cx"], p["cy"]) for p in positions}

        # 2. 找所有上升-下降弧
        arcs = self._find_arcs(frames, xs, ys_smooth, fps)

        # 3. 时间间隔去重
        arcs = self._deduplicate(arcs, fps)

        # 4. 估计篮筐位置
        hoop_x, hoop_y = self._estimate_hoop(arcs)

        # 5. 判定 make/miss（用间隙+穿越分析）
        shots = []
        for arc in arcs:
            shot = ShotEvent(
                start_frame=arc["start_frame"],
                peak_frame=arc["peak_frame"],
                end_frame=arc["end_frame"],
                start_time=arc["start_frame"] / fps,
                peak_time=arc["peak_frame"] / fps,
                end_time=arc["end_frame"] / fps,
                arc_height=arc["arc_height"],
                release_y=arc["start_y"],
                peak_y=arc["peak_y"],
                end_y=arc["end_y"],
                end_x=arc["end_x"],
                peak_x=arc["peak_x"],
                release_x=arc["start_x"],
            )
            shot.result = self._judge_result_v2(
                shot, hoop_x, hoop_y, frame_to_pos, fps,
            )
            shots.append(shot)

        makes = sum(1 for s in shots if s.result == "make")
        misses = sum(1 for s in shots if s.result == "miss")
        unknown = sum(1 for s in shots if s.result == "unknown")

        result = TrajectoryAnalysisResult(
            total_shots=len(shots),
            makes=makes,
            misses=misses,
            unknown=unknown,
            shots=shots,
            estimated_hoop_x=hoop_x,
            estimated_hoop_y=hoop_y,
        )

        logger.info(
            "轨迹分析: %d 次投篮, %d 命中, %d 未中, %d 未知 | 篮筐估计 (%.3f, %.3f)",
            result.total_shots, makes, misses, unknown, hoop_x, hoop_y,
        )
        return result

    @staticmethod
    def _median_filter(arr: np.ndarray, window: int) -> np.ndarray:
        """一维中值滤波。"""
        if len(arr) < window:
            return arr.copy()
        result = arr.copy()
        half = window // 2
        for i in range(half, len(arr) - half):
            result[i] = np.median(arr[i - half:i + half + 1])
        return result

    def _find_arcs(
        self,
        frames: np.ndarray,
        xs: np.ndarray,
        ys: np.ndarray,
        fps: float,
    ) -> list[dict]:
        """找所有满足条件的上升-下降弧。"""
        arcs = []
        n = len(ys)
        i = 0

        while i < n - 2:
            # 找上升起点: y 开始减小（画面中向上）
            if ys[i + 1] < ys[i] - 0.005:
                start_idx = i
                # 找顶点: y 最小值
                peak_idx = i + 1
                j = i + 2
                while j < n and ys[j] <= ys[peak_idx] + 0.008:
                    if ys[j] < ys[peak_idx]:
                        peak_idx = j
                    j += 1

                # 弧高
                arc_height = ys[start_idx] - ys[peak_idx]
                if arc_height < self._min_arc:
                    i = peak_idx + 1
                    continue

                # 找下降终点: y 开始增大然后停止或反转
                end_idx = peak_idx
                while end_idx + 1 < n and ys[end_idx + 1] > ys[end_idx] - 0.005:
                    end_idx += 1
                    # 不要跑太远
                    time_from_peak = (frames[end_idx] - frames[peak_idx]) / fps
                    if time_from_peak > 2.0:
                        break

                arcs.append({
                    "start_frame": int(frames[start_idx]),
                    "peak_frame": int(frames[peak_idx]),
                    "end_frame": int(frames[end_idx]),
                    "start_y": float(ys[start_idx]),
                    "peak_y": float(ys[peak_idx]),
                    "end_y": float(ys[end_idx]),
                    "start_x": float(xs[start_idx]),
                    "peak_x": float(xs[peak_idx]),
                    "end_x": float(xs[end_idx]),
                    "arc_height": float(arc_height),
                })

                i = end_idx + 1
            else:
                i += 1

        return arcs

    def _deduplicate(self, arcs: list[dict], fps: float = 30.0) -> list[dict]:
        """时间间隔去重：同一时间窗口内只保留弧高最大的。"""
        if not arcs:
            return []

        arcs.sort(key=lambda a: a["start_frame"])
        result = [arcs[0]]

        for arc in arcs[1:]:
            last = result[-1]
            frame_gap = arc["peak_frame"] - last["peak_frame"]
            if frame_gap < self._min_interval * fps:
                if arc["arc_height"] > last["arc_height"]:
                    result[-1] = arc
            else:
                result.append(arc)

        return result

    @staticmethod
    def _estimate_hoop(arcs: list[dict]) -> tuple[float, float]:
        """估计篮筐位置。

        篮筐 x: 弧顶点 x 的中位数（球在篮筐正上方到达顶点）
        篮筐 y: 弧顶点 y 的中位数 + 小偏移（篮筐在弧顶下方一点）
        """
        if not arcs:
            return (0.5, 0.3)

        # 只用弧高较大的（更可能是真实投篮）
        big_arcs = [a for a in arcs if a["arc_height"] > 0.2]
        if not big_arcs:
            big_arcs = arcs

        peak_xs = [a["peak_x"] for a in big_arcs]
        peak_ys = [a["peak_y"] for a in big_arcs]

        hoop_x = float(np.median(peak_xs))
        hoop_y = float(np.median(peak_ys)) + 0.03  # 篮筐比弧顶略低

        return (hoop_x, hoop_y)

    # -- make/miss 判定 --

    @staticmethod
    def _judge_result_v2(
        shot: ShotEvent,
        hoop_x: float,
        hoop_y: float,
        frame_to_pos: dict[int, tuple[float, float]],
        fps: float,
    ) -> str:
        """改进的 make/miss 判定。

        核心思路:
        1. 球在下降阶段经过篮筐 y 高度时的 x 距离
        2. 弧顶 x 与篮筐 x 的对齐度
        3. 球在到达篮筐附近后是否有短暂"消失"（进网检测丢失）

        评分制: 综合多个信号给分, > 0.5 判 make
        """
        score = 0.0

        # 信号1: 弧顶 x 与篮筐 x 对齐 (越近越可能进)
        peak_x_dist = abs(shot.peak_x - hoop_x)
        if peak_x_dist < 0.05:
            score += 0.3
        elif peak_x_dist < 0.1:
            score += 0.15

        # 信号2: 弧顶 y 接近篮筐 y (球到达篮筐高度)
        peak_y_dist = abs(shot.peak_y - hoop_y)
        if peak_y_dist < 0.05:
            score += 0.2
        elif peak_y_dist < 0.1:
            score += 0.1

        # 信号3: 弧的终点 x 与篮筐 x 对齐
        end_x_dist = abs(shot.end_x - hoop_x)
        if end_x_dist < 0.06:
            score += 0.2
        elif end_x_dist < 0.12:
            score += 0.1

        # 信号4: 检测间隙分析 — 进球后球常常在网里"消失"几帧
        # 检查 peak_frame 到 peak_frame+30 之间有多少帧没有检测到球
        gap_frames = 0
        check_start = shot.peak_frame + 3
        check_end = min(shot.peak_frame + int(fps), shot.end_frame + int(fps * 0.5))
        for f in range(check_start, check_end):
            if f not in frame_to_pos:
                gap_frames += 1

        gap_ratio = gap_frames / max(1, check_end - check_start)
        if gap_ratio > 0.4:
            score += 0.25  # 大量丢失 = 球可能进网了
        elif gap_ratio > 0.2:
            score += 0.1

        # 信号5: 弧高越高越可能是正式投篮（不是运球抬高）
        if shot.arc_height > 0.3:
            score += 0.1

        if score >= 0.55:
            return "make"
        elif score <= 0.25:
            return "miss"
        return "unknown"

        return (hoop_x, hoop_y)
