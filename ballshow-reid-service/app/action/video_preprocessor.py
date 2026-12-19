"""视频预处理：抽帧 + TSM 格式归一化。"""

from __future__ import annotations

import logging
from pathlib import Path

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# ImageNet 归一化参数
_IMAGENET_MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
_IMAGENET_STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def decode_video_frames(
    video_path: str | Path,
    clip_start: float = 0.0,
    clip_end: float = -1.0,
    max_frames: int = 0,
) -> tuple[list[np.ndarray], float, int]:
    """解码视频帧。

    Returns:
        (frames_rgb, fps, total_frame_count)
    """
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise ValueError(f"无法打开视频: {video_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    start_frame = int(clip_start * fps) if clip_start > 0 else 0
    end_frame = int(clip_end * fps) if clip_end > 0 else total_frames

    if start_frame > 0:
        cap.set(cv2.CAP_PROP_POS_FRAMES, start_frame)

    frames: list[np.ndarray] = []
    frame_idx = start_frame
    while frame_idx < end_frame:
        ret, frame = cap.read()
        if not ret:
            break
        frames.append(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
        frame_idx += 1
        if max_frames > 0 and len(frames) >= max_frames:
            break

    cap.release()
    return frames, fps, total_frames


def sample_frames_tsm(
    frames: list[np.ndarray],
    num_segments: int = 8,
) -> list[np.ndarray]:
    """TSM 均匀分段采样：将视频分为 num_segments 段，每段取中间帧。"""
    n = len(frames)
    if n == 0:
        return []
    if n <= num_segments:
        # 帧数不足时重复填充
        sampled = list(frames)
        while len(sampled) < num_segments:
            sampled.append(frames[-1])
        return sampled

    segment_len = n / num_segments
    indices = [int(segment_len * i + segment_len / 2) for i in range(num_segments)]
    indices = [min(idx, n - 1) for idx in indices]
    return [frames[i] for i in indices]


def preprocess_for_tsm(
    frames: list[np.ndarray],
    target_size: tuple[int, int] = (224, 224),
) -> np.ndarray:
    """将采样帧预处理为 PP-TSM ONNX 输入张量。

    PP-TSM 输入: (1, num_segments * 3, H, W) float32
    """
    processed = []
    for frame in frames:
        # Resize
        img = cv2.resize(frame, target_size, interpolation=cv2.INTER_LINEAR)
        # uint8 → float32 [0, 1]
        img = img.astype(np.float32) / 255.0
        # ImageNet 归一化
        img = (img - _IMAGENET_MEAN) / _IMAGENET_STD
        # HWC → CHW
        img = img.transpose(2, 0, 1)
        processed.append(img)

    # 堆叠: (num_segments, 3, H, W) → reshape → (1, num_segments*3, H, W)
    stacked = np.stack(processed, axis=0)  # (S, 3, H, W)
    batch = stacked.reshape(1, -1, target_size[0], target_size[1])  # (1, S*3, H, W)
    return batch.astype(np.float32)


def preprocess_video(
    video_path: str | Path,
    num_segments: int = 8,
    target_size: tuple[int, int] = (224, 224),
    clip_start: float = 0.0,
    clip_end: float = -1.0,
) -> tuple[np.ndarray, float, int]:
    """完整的视频预处理管道。

    Returns:
        (input_tensor, fps, total_frames)
    """
    frames, fps, total_frames = decode_video_frames(
        video_path, clip_start, clip_end,
    )
    if not frames:
        raise ValueError(f"视频未解码到任何帧: {video_path}")

    sampled = sample_frames_tsm(frames, num_segments)
    tensor = preprocess_for_tsm(sampled, target_size)
    return tensor, fps, total_frames


def preprocess_frame_array(
    frames: list[np.ndarray],
    num_segments: int = 8,
    target_size: tuple[int, int] = (224, 224),
) -> np.ndarray:
    """从已有帧数组预处理。"""
    sampled = sample_frames_tsm(frames, num_segments)
    return preprocess_for_tsm(sampled, target_size)
