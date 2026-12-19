"""球员速度热力图 — 从关键点序列计算帧间运动速度并生成网格化热力数据.

借鉴 sport-vision 项目的运动热力图思想。
输出: 归一化坐标空间的网格速度分布，供前端 ECharts heatmap 渲染。
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

import numpy as np

from app.pose.schemas import Keypoint, Keypoint3D


@dataclass
class SpeedHeatmap:
    """速度热力图数据。"""
    grid: list[list[float]]     # [rows][cols] 归一化热度 0-1
    rows: int = 16
    cols: int = 10
    max_speed: float = 0.0      # 最大帧间速度
    avg_speed: float = 0.0      # 平均速度
    peak_region: tuple[int, int] = (0, 0)  # 最热网格坐标
    total_frames: int = 0
    movement_stats: dict = field(default_factory=dict)


def compute_speed_heatmap(
    keypoints_seq: list[list[Keypoint]] | list[list[Keypoint3D]],
    rows: int = 16,
    cols: int = 10,
    fps: float = 30.0,
) -> SpeedHeatmap:
    """从关键点序列计算速度热力图.

    对每一对相邻帧，计算关键点的位移速度，
    在归一化坐标空间上统计每个网格cell的累计速度。

    Args:
        keypoints_seq: 每帧的关键点列表
        rows: 网格行数（纵向分辨率）
        cols: 网格列数（横向分辨率）
        fps: 视频帧率

    Returns:
        SpeedHeatmap 数据
    """
    grid = np.zeros((rows, cols), dtype=np.float64)
    total_frames = len(keypoints_seq)

    if total_frames < 2:
        return SpeedHeatmap(
            grid=[[0.0] * cols for _ in range(rows)],
            rows=rows, cols=cols, total_frames=total_frames,
        )

    dt = 1.0 / fps if fps > 0 else 1.0 / 30.0
    all_speeds: list[float] = []

    # 追踪关键关节的运动
    track_joints = {
        "nose", "left_shoulder", "right_shoulder",
        "left_hip", "right_hip", "left_wrist", "right_wrist",
        "left_ankle", "right_ankle",
    }

    for i in range(1, total_frames):
        prev_kps = {kp.name: kp for kp in keypoints_seq[i - 1]}
        curr_kps = {kp.name: kp for kp in keypoints_seq[i]}

        for name in track_joints:
            if name not in prev_kps or name not in curr_kps:
                continue
            p, c = prev_kps[name], curr_kps[name]

            # 帧间位移（归一化坐标）
            dx = c.x - p.x
            dy = c.y - p.y
            displacement = math.sqrt(dx * dx + dy * dy)
            speed = displacement / dt  # 归一化坐标/秒

            # 当前位置映射到网格
            col = min(cols - 1, max(0, int(c.x * cols)))
            row = min(rows - 1, max(0, int(c.y * rows)))

            grid[row, col] += speed
            all_speeds.append(speed)

    # 归一化到 0-1
    max_val = grid.max()
    if max_val > 0:
        grid_normalized = grid / max_val
    else:
        grid_normalized = grid

    # 统计
    max_speed = max(all_speeds) if all_speeds else 0.0
    avg_speed = sum(all_speeds) / len(all_speeds) if all_speeds else 0.0
    peak_idx = np.unravel_index(np.argmax(grid), grid.shape)

    # 分区域统计
    mid_row = rows // 2
    upper_activity = float(grid[:mid_row].sum())
    lower_activity = float(grid[mid_row:].sum())
    total_activity = upper_activity + lower_activity
    if total_activity > 0:
        upper_pct = round(upper_activity / total_activity * 100, 1)
        lower_pct = round(lower_activity / total_activity * 100, 1)
    else:
        upper_pct = lower_pct = 50.0

    mid_col = cols // 2
    left_activity = float(grid[:, :mid_col].sum())
    right_activity = float(grid[:, mid_col:].sum())
    lr_total = left_activity + right_activity
    if lr_total > 0:
        left_pct = round(left_activity / lr_total * 100, 1)
        right_pct = round(right_activity / lr_total * 100, 1)
    else:
        left_pct = right_pct = 50.0

    return SpeedHeatmap(
        grid=[[round(float(grid_normalized[r, c]), 3) for c in range(cols)] for r in range(rows)],
        rows=rows,
        cols=cols,
        max_speed=round(max_speed, 4),
        avg_speed=round(avg_speed, 4),
        peak_region=(int(peak_idx[0]), int(peak_idx[1])),
        total_frames=total_frames,
        movement_stats={
            "upper_body_pct": upper_pct,
            "lower_body_pct": lower_pct,
            "left_side_pct": left_pct,
            "right_side_pct": right_pct,
        },
    )
