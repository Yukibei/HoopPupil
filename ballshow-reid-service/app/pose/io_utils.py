"""姿态分析文件与视频辅助函数。"""

from __future__ import annotations

import io
import tempfile
from pathlib import Path

import cv2
import numpy as np
from fastapi import HTTPException, UploadFile
from PIL import Image

from app.pose import runtime

_IMG_SUFFIXES = {".jpg", ".jpeg", ".png"}
_VIDEO_SUFFIXES = {".mp4", ".avi", ".mov", ".mkv"}
_MAX_IMG_SIZE = 10 * 1024 * 1024
_MAX_VIDEO_SIZE = 100 * 1024 * 1024


def get_suffix(filename: str) -> str:
    return Path(filename).suffix.lower()


async def read_image(file: UploadFile) -> np.ndarray:
    suffix = get_suffix(file.filename or "")
    if suffix not in _IMG_SUFFIXES:
        raise HTTPException(400, f"不支持的图片格式，仅支持 {_IMG_SUFFIXES}")
    data = await file.read()
    if not data:
        raise HTTPException(400, "上传文件为空")
    if len(data) > _MAX_IMG_SIZE:
        raise HTTPException(400, f"文件超过限制 ({_MAX_IMG_SIZE // (1024 * 1024)} MB)")
    try:
        return np.array(Image.open(io.BytesIO(data)).convert("RGB"))
    except Exception as exc:
        raise HTTPException(400, f"图片解码失败: {exc}") from exc


async def save_temp_video(file: UploadFile) -> tuple[Path, str]:
    suffix = get_suffix(file.filename or "")
    if suffix not in _VIDEO_SUFFIXES:
        raise HTTPException(400, f"不支持的视频格式，仅支持 {_VIDEO_SUFFIXES}")
    data = await file.read()
    if not data:
        raise HTTPException(400, "上传文件为空")
    if len(data) > _MAX_VIDEO_SIZE:
        raise HTTPException(400, f"视频文件超过限制 ({_MAX_VIDEO_SIZE // (1024 * 1024)} MB)")
    temp_file = tempfile.NamedTemporaryFile(suffix=suffix, delete=False)
    temp_file.write(data)
    temp_file.close()
    return Path(temp_file.name), suffix


def decode_video_frames(video_path: Path, max_frames: int = 300) -> tuple[list[np.ndarray], float, int]:
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise HTTPException(400, "视频文件无法打开")
    try:
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        sample_indices: set[int] | None = None
        if total > max_frames > 0:
            sample_indices = set(np.linspace(0, total - 1, max_frames, dtype=int))

        frames: list[np.ndarray] = []
        frame_idx = 0
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            if sample_indices is None or frame_idx in sample_indices:
                frames.append(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
            frame_idx += 1

        if not frames:
            raise HTTPException(400, "视频解码后无有效帧")
        return frames, fps, frame_idx
    finally:
        cap.release()


def frames_to_2d_keypoints(frames: list[np.ndarray]) -> list[list]:
    pose_analyzer = runtime.get_pose_analyzer()
    if pose_analyzer is None:
        raise HTTPException(503, "姿态分析服务不可用")
    return [pose_analyzer.analyze(frame).keypoints for frame in frames]


def frames_to_3d_keypoints(frames: list[np.ndarray]) -> list[list]:
    pose_analyzer = runtime.get_pose_analyzer()
    if pose_analyzer is None:
        raise HTTPException(503, "姿态分析服务不可用")
    return [pose_analyzer.analyze_3d(frame) for frame in frames]
