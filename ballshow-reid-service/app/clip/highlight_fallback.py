"""帧差法运动热点检测 — scoring 候选不足时的补充源。

与原 frames.py 中 detect_highlight_segments 不同：
1. 使用光流估计而非简单灰度差，能捕捉运动方向
2. 检测"垂直运动高峰"（投篮弧线：先向上再向下）
3. 输出格式与 ScoreEvent 对齐，方便后续 VLM 审核
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# 采样步长：每 N 帧取一帧做光流分析
_SAMPLE_STRIDE = 3
# 目标分析帧率：运动热点检测不需要逐帧做光流
_TARGET_ANALYSIS_FPS = 6.0
# 分析时的最大宽度：显著降低 Farneback 光流 CPU 开销
_MAX_ANALYSIS_WIDTH = 320
# 最多保留的采样点数量，避免长视频在线性放大
_MAX_SAMPLE_COUNT = 180
# 运动热点最小间隔（秒）
_MIN_GAP_SEC = 4.0
# 每个热点的默认片段半径（秒）
_SEGMENT_RADIUS_SEC = 5.0
# 运动得分 top-N 百分位作为阈值
_TOP_PERCENTILE = 85


@dataclass
class MotionHotspot:
    """一个运动热点候选。"""
    time_sec: float
    motion_score: float
    vertical_change: float
    start_sec: float
    end_sec: float


def detect_motion_hotspots(
    video_path: str | Path,
    max_count: int = 6,
    segment_radius: float = _SEGMENT_RADIUS_SEC,
) -> list[MotionHotspot]:
    """检测视频中运动最剧烈的片段，优先选择垂直运动变化大的区间。

    返回按时间排序的热点列表，每个热点包含前后 segment_radius 秒的片段范围。
    """
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        logger.warning("无法打开视频进行运动热点检测: %s", video_path)
        return []

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    frame_width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
    duration = total_frames / fps if fps > 0 else 0.0

    if duration < 3.0:
        cap.release()
        return []

    sample_stride, resize_width = _resolve_analysis_settings(
        fps=fps,
        frame_width=frame_width,
        total_frames=total_frames,
    )
    # 收集逐帧运动信息
    scores = _compute_motion_scores(
        cap,
        sample_stride=sample_stride,
        resize_width=resize_width,
    )
    cap.release()

    if not scores:
        return []

    # 选择运动高峰
    hotspots = _select_hotspots(
        scores,
        fps,
        duration,
        max_count,
        segment_radius,
        sample_stride=sample_stride,
    )
    logger.info(
        "运动热点检测: 视频 %.1fs, 采样 %d 点, stride=%d, resize_width=%d, 产出 %d 热点",
        duration, len(scores), sample_stride, resize_width, len(hotspots),
    )
    return hotspots


def _resolve_analysis_settings(
    fps: float,
    frame_width: int,
    total_frames: int,
) -> tuple[int, int]:
    """根据视频规模推导轻量分析参数。"""
    normalized_fps = fps if fps > 0 else 30.0
    sample_stride = max(_SAMPLE_STRIDE, int(round(normalized_fps / _TARGET_ANALYSIS_FPS)))
    if total_frames > _MAX_SAMPLE_COUNT * sample_stride:
        sample_stride = max(sample_stride, int(np.ceil(total_frames / _MAX_SAMPLE_COUNT)))

    if frame_width <= 0:
        resize_width = _MAX_ANALYSIS_WIDTH
    else:
        resize_width = min(frame_width, _MAX_ANALYSIS_WIDTH)
    return sample_stride, resize_width


def _prepare_analysis_gray(
    frame: np.ndarray,
    resize_width: int,
) -> np.ndarray:
    """将分析帧降采样到轻量尺寸后再转灰度。"""
    if resize_width > 0 and frame.shape[1] > resize_width:
        scale = resize_width / frame.shape[1]
        resized_height = max(1, int(round(frame.shape[0] * scale)))
        frame = cv2.resize(frame, (resize_width, resized_height), interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    return cv2.GaussianBlur(gray, (5, 5), 0)


def _compute_motion_scores(
    cap: cv2.VideoCapture,
    sample_stride: int,
    resize_width: int,
) -> list[tuple[int, float, float]]:
    """计算每个采样帧的运动强度和垂直运动分量。

    返回 [(frame_idx, motion_magnitude, vertical_component), ...]
    """
    scores: list[tuple[int, float, float]] = []
    prev_gray: np.ndarray | None = None
    frame_idx = 0

    while True:
        ok = cap.grab()
        if not ok:
            break

        if frame_idx % sample_stride != 0:
            frame_idx += 1
            continue

        ok, frame = cap.retrieve()
        if not ok:
            frame_idx += 1
            continue

        gray = _prepare_analysis_gray(frame, resize_width)

        if prev_gray is not None:
            # 使用 Farneback 光流估计
            flow = cv2.calcOpticalFlowFarneback(
                prev_gray, gray, None,
                pyr_scale=0.5, levels=3, winsize=15,
                iterations=3, poly_n=5, poly_sigma=1.2, flags=0,
            )
            # 计算水平和垂直分量的 magnitude
            mag = np.sqrt(flow[..., 0] ** 2 + flow[..., 1] ** 2)
            motion_magnitude = float(np.percentile(mag, 95))

            # 垂直分量（正值=向下运动）— 投篮弧线先上后下
            vertical = float(np.mean(flow[..., 1]))
            scores.append((frame_idx, motion_magnitude, vertical))

        prev_gray = gray

        frame_idx += 1

    return scores


def _select_hotspots(
    scores: list[tuple[int, float, float]],
    fps: float,
    duration: float,
    max_count: int,
    segment_radius: float,
    sample_stride: int = _SAMPLE_STRIDE,
) -> list[MotionHotspot]:
    """从运动分数中选择 top 热点，优先垂直运动变化大的。"""
    if not scores:
        return []

    magnitudes = [s[1] for s in scores]
    threshold = float(np.percentile(magnitudes, _TOP_PERCENTILE))

    # 先筛选超过阈值的帧
    candidates = [
        (idx, mag, vert)
        for idx, mag, vert in scores
        if mag >= threshold
    ]

    if not candidates:
        # fallback: 取最高的几个
        candidates = sorted(scores, key=lambda s: s[1], reverse=True)[:max_count * 2]

    # 检测垂直运动变化（先上后下 = 投篮弧线）
    scored_candidates: list[tuple[float, int, float, float]] = []
    score_map = {s[0]: (s[1], s[2]) for s in scores}

    for idx, mag, vert in candidates:
        # 查找前后帧的垂直方向变化
        vert_change = _compute_vertical_change(idx, score_map, fps, sample_stride)
        # 综合得分 = 运动强度 × (1 + 垂直变化权重)
        composite = mag * (1.0 + min(2.0, abs(vert_change)) * 0.5)
        scored_candidates.append((composite, idx, mag, vert_change))

    scored_candidates.sort(key=lambda x: x[0], reverse=True)

    # 去重：确保热点间距 >= _MIN_GAP_SEC
    selected: list[MotionHotspot] = []
    for composite, idx, mag, vert_change in scored_candidates:
        if len(selected) >= max_count:
            break
        time_sec = idx / fps
        if any(abs(time_sec - h.time_sec) < _MIN_GAP_SEC for h in selected):
            continue

        start_sec = max(0.0, time_sec - segment_radius)
        end_sec = min(duration, time_sec + segment_radius)
        if end_sec - start_sec < 2.0:
            continue

        selected.append(MotionHotspot(
            time_sec=round(time_sec, 2),
            motion_score=round(mag, 3),
            vertical_change=round(vert_change, 3),
            start_sec=round(start_sec, 2),
            end_sec=round(end_sec, 2),
        ))

    selected.sort(key=lambda h: h.time_sec)
    return selected


def _compute_vertical_change(
    frame_idx: int,
    score_map: dict[int, tuple[float, float]],
    fps: float,
    sample_stride: int = _SAMPLE_STRIDE,
) -> float:
    """检测 frame_idx 附近的垂直运动方向变化幅度。

    投篮弧线特征：前几帧垂直分量为负（向上），后几帧为正（向下）。
    返回变化量，越大说明越可能是投篮弧线。
    """
    look_range = int(fps * 0.5)  # 前后 0.5 秒
    before_verts: list[float] = []
    after_verts: list[float] = []

    for offset in range(1, look_range + 1):
        before_idx = frame_idx - offset * sample_stride
        after_idx = frame_idx + offset * sample_stride

        if before_idx in score_map:
            before_verts.append(score_map[before_idx][1])
        if after_idx in score_map:
            after_verts.append(score_map[after_idx][1])

    if not before_verts or not after_verts:
        return 0.0

    avg_before = sum(before_verts) / len(before_verts)
    avg_after = sum(after_verts) / len(after_verts)

    # 正值 = 从向上变为向下（投篮弧线）
    return avg_after - avg_before
