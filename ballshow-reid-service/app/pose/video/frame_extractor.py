"""KeyFrameExtractor —— 智能关键帧提取器。

基于姿态变化幅度的局部极值检测，自动识别动作阶段节点。

流程: OpenCV 抽帧 -> 每帧姿态检测 -> 计算帧间变化 -> 选择局部极值帧

时间复杂度: O(F * P)，F 为视频总帧数，P 为每帧姿态检测耗时
空间复杂度: O(F) 存储变化量序列
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from pathlib import Path
from typing import TYPE_CHECKING

import cv2
import numpy as np

from app.pose.schemas import Keypoint, Keypoint3D, PoseResult

if TYPE_CHECKING:
    from app.pose.analyzer import PoseAnalyzer

logger = logging.getLogger(__name__)

# 默认抽帧间隔（每隔 N 帧取一帧，降低计算量）
_SAMPLE_INTERVAL = 3
_MAX_SAMPLED_FRAMES = 60
_SHORT_VIDEO_FRAME_THRESHOLD = 360
_SHORT_VIDEO_MAX_SAMPLED_FRAMES = 40


@dataclass
class KeyFrame:
    """关键帧数据。"""

    frame_index: int
    timestamp_sec: float
    image_rgb: np.ndarray
    pose_result: PoseResult
    keypoints_3d: list[Keypoint3D] = field(default_factory=list)
    change_score: float = 0.0

    def to_dict(self) -> dict:
        """序列化为字典（不包含图片数组）。"""
        return {
            "frame_index": self.frame_index,
            "timestamp_sec": round(self.timestamp_sec, 3),
            "keypoints": [kp.to_dict() for kp in self.pose_result.keypoints],
            "keypoints_3d": [kp.to_dict() for kp in self.keypoints_3d],
            "change_score": round(self.change_score, 4),
        }


@dataclass(frozen=True)
class FrameScanResult:
    """单轮视频扫描结果，复用采样帧与关键帧，避免重复姿态推理。"""

    sampled_frames: list[KeyFrame]
    key_frames: list[KeyFrame]
    fps: float
    total_frames: int

    @property
    def duration_sec(self) -> float:
        return self.total_frames / self.fps if self.fps > 0 else 0.0


class KeyFrameExtractor:
    """智能关键帧提取器。

    基于姿态变化幅度取局部极值，自动识别动作阶段节点。
    """

    def __init__(
        self,
        min_frames: int = 3,
        max_frames: int = 8,
        change_threshold: float = 0.15,
    ) -> None:
        """初始化提取器。

        参数:
            min_frames: 最少提取帧数。
            max_frames: 最多提取帧数。
            change_threshold: 变化幅度阈值（低于此值的帧不被视为关键帧）。
        """
        self._min_frames = min_frames
        self._max_frames = max_frames
        self._change_threshold = change_threshold

    def extract(
        self,
        video_path: Path,
        pose_analyzer: PoseAnalyzer,
    ) -> list[KeyFrame]:
        return self.scan(video_path, pose_analyzer).key_frames

    def scan(
        self,
        video_path: Path,
        pose_analyzer: PoseAnalyzer,
    ) -> FrameScanResult:
        """从视频提取关键帧。

        参数:
            video_path: 视频文件路径。
            pose_analyzer: PoseAnalyzer 实例。

        返回:
            关键帧列表（按时间顺序）。

        异常:
            RuntimeError: 视频文件无法打开或为空。
        """
        cap = cv2.VideoCapture(str(video_path))
        if not cap.isOpened():
            raise RuntimeError(f"无法打开视频文件: {video_path}")

        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        logger.info("视频信息: fps=%.1f, total_frames=%d", fps, total_frames)

        # 第一遍：抽样检测所有帧的姿态
        all_frames = self._scan_frames(cap, pose_analyzer, fps, self._resolve_sample_interval(total_frames))
        cap.release()

        if len(all_frames) < 2:
            logger.warning("有效帧数不足 (%d)，返回全部帧", len(all_frames))
            self._hydrate_keypoints_3d(all_frames, pose_analyzer)
            return FrameScanResult(
                sampled_frames=all_frames,
                key_frames=all_frames,
                fps=fps,
                total_frames=total_frames,
            )

        # 计算帧间变化量
        changes = self._compute_all_changes(all_frames)

        # 选择关键帧：兼顾动作峰值和时间覆盖，避免结果看起来像随机截帧
        result = self._select_key_frame_indices(changes)

        key_frames = [all_frames[i] for i in result]
        self._hydrate_keypoints_3d(key_frames, pose_analyzer)
        logger.info("提取关键帧: %d 帧 (共扫描 %d 帧)", len(key_frames), len(all_frames))
        return FrameScanResult(
            sampled_frames=all_frames,
            key_frames=key_frames,
            fps=fps,
            total_frames=total_frames,
        )

    def _scan_frames(
        self,
        cap: cv2.VideoCapture,
        analyzer: PoseAnalyzer,
        fps: float,
        sample_interval: int,
    ) -> list[KeyFrame]:
        """扫描视频所有采样帧，返回带姿态结果的帧列表。"""
        frames: list[KeyFrame] = []
        frame_idx = 0

        while True:
            ret, bgr = cap.read()
            if not ret:
                break

            if frame_idx % sample_interval == 0:
                rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
                pose_result = analyzer.analyze(rgb)
                timestamp = frame_idx / fps

                frames.append(KeyFrame(
                    frame_index=frame_idx,
                    timestamp_sec=timestamp,
                    image_rgb=rgb,
                    pose_result=pose_result,
                    change_score=0.0,
                ))

            frame_idx += 1

        return frames

    def _compute_all_changes(self, frames: list[KeyFrame]) -> list[float]:
        """计算所有相邻帧的姿态变化量。"""
        changes = [0.0]  # 首帧变化量为 0
        for i in range(1, len(frames)):
            change = self._compute_pose_change(
                frames[i - 1].pose_result.keypoints,
                frames[i].pose_result.keypoints,
            )
            changes.append(change)
            # 更新帧的 change_score（KeyFrame 是 dataclass 非 frozen）
            object.__setattr__(frames[i], "change_score", change)
        return changes

    @staticmethod
    def _compute_pose_change(
        prev: list[Keypoint],
        curr: list[Keypoint],
    ) -> float:
        """计算两帧关键点变化量（可见关键点欧氏距离均值）。

        时间复杂度: O(K)，K = 17
        """
        total_dist = 0.0
        count = 0
        for p, c in zip(prev, curr):
            if p.confidence < 0.3 or c.confidence < 0.3:
                continue
            dx = p.x - c.x
            dy = p.y - c.y
            total_dist += (dx * dx + dy * dy) ** 0.5
            count += 1
        return total_dist / count if count > 0 else 0.0

    def _select_peak_frames(self, changes: list[float]) -> list[int]:
        """选择变化幅度的局部极值帧索引。

        策略：
        1. 首先找局部极值（比前后相邻帧都大）
        2. 然后加入全局最高值（即使不是局部极值）
        3. 按变化量降序排序
        """
        peaks: list[tuple[float, int]] = []

        # 找局部极值
        for i in range(1, len(changes) - 1):
            if changes[i] < self._change_threshold:
                continue
            if changes[i] >= changes[i - 1] and changes[i] >= changes[i + 1]:
                peaks.append((changes[i], i))

        # 加入全局最高值（如果还没有）
        if changes:
            max_val = max(changes)
            if max_val >= self._change_threshold:
                max_idx = changes.index(max_val)
                if not any(idx == max_idx for _, idx in peaks):
                    peaks.append((max_val, max_idx))

        # 按变化量降序排序，取前 max_frames 个
        peaks.sort(reverse=True)
        indices = [idx for _, idx in peaks[: self._max_frames]]

        # 如果峰值不够，补充变化量最大的帧
        if len(indices) < self._min_frames:
            ranked = sorted(range(len(changes)), key=lambda i: changes[i], reverse=True)
            for idx in ranked:
                if idx not in indices:
                    indices.append(idx)
                if len(indices) >= self._min_frames:
                    break

        return sorted(indices)

    def _select_key_frame_indices(self, changes: list[float]) -> list[int]:
        """选择关键帧：优先峰值，再补充时间均匀。

        策略：
        1. 如果变化量都很低，均匀分布
        2. 否则：
           - 优先选择所有峰值帧
           - 剩余预算用于时间均匀分布
           - 最后补充变化量最大的帧
        """
        total = len(changes)
        if total <= 0:
            return []

        target_count = min(total, self._max_frames)
        if max(changes, default=0.0) < self._change_threshold:
            return self._build_even_indices(total, target_count)

        # 选择峰值帧
        peak_indices = self._select_peak_frames(changes)
        if not peak_indices:
            return self._build_even_indices(total, target_count)

        selected: list[int] = []

        # 第一步：加入所有峰值帧（优先级最高）
        for idx in peak_indices:
            if idx not in selected:
                selected.append(idx)

        # 第二步：如果还有预算，补充时间均匀分布帧
        if len(selected) < target_count:
            anchor_budget = target_count - len(selected)
            anchors = self._build_even_indices(total, anchor_budget)
            for idx in anchors:
                if idx not in selected:
                    selected.append(idx)

        # 第三步：如果还不够，补充变化量最大的帧
        if len(selected) < target_count:
            ranked = sorted(range(total), key=lambda i: changes[i], reverse=True)
            for idx in ranked:
                if idx not in selected:
                    selected.append(idx)
                if len(selected) >= target_count:
                    break

        return sorted(selected[:target_count])

    @staticmethod
    def _build_even_indices(total: int, count: int) -> list[int]:
        if total <= 0 or count <= 0:
            return []
        if count >= total:
            return list(range(total))

        indices = np.linspace(0, total - 1, count)
        result: list[int] = []
        for value in indices:
            idx = int(round(float(value)))
            if idx not in result:
                result.append(idx)

        if result[0] != 0:
            result[0] = 0
        if result[-1] != total - 1:
            result[-1] = total - 1

        while len(result) < count:
            for idx in range(total):
                if idx not in result:
                    result.append(idx)
                if len(result) >= count:
                    break

        return sorted(result[:count])

    @staticmethod
    def _resolve_sample_interval(total_frames: int) -> int:
        frame_budget = _SHORT_VIDEO_MAX_SAMPLED_FRAMES if total_frames <= _SHORT_VIDEO_FRAME_THRESHOLD else _MAX_SAMPLED_FRAMES
        return max(_SAMPLE_INTERVAL, (max(total_frames, 1) + frame_budget - 1) // frame_budget)

    @staticmethod
    def _hydrate_keypoints_3d(frames: list[KeyFrame], analyzer: PoseAnalyzer) -> None:
        for frame in frames:
            if frame.keypoints_3d:
                continue
            object.__setattr__(frame, "keypoints_3d", analyzer.analyze_3d(frame.image_rgb))
