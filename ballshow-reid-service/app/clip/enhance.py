"""视频画质增强处理。"""

from __future__ import annotations

import tempfile
from pathlib import Path

import cv2
import numpy as np

from app.clip.frames import (
    cfg,
    ensure_even,
    fit_to_box,
    merge_original_audio,
    process_frames,
    video_meta,
)


def enhance_video(input_path: Path, output_path: Path, config: dict) -> Path:
    """按模式执行超分、降噪、锐化和色彩修复。"""
    meta = video_meta(input_path)
    target = _resolve_target_size(meta["width"], meta["height"], config)
    modes = cfg(config, "enhance_modes", "enhanceModes", default=[])
    if not isinstance(modes, list):
        modes = []

    with tempfile.TemporaryDirectory(prefix="ballshow_enhance_") as tmp:
        temp_video = Path(tmp) / "enhance_video.mp4"
        process_frames(input_path, temp_video, lambda frame: _enhance_frame(frame, target, modes), target)
        merge_original_audio(temp_video, input_path, output_path)
    return output_path


def _enhance_frame(
    frame: np.ndarray,
    target: tuple[int, int],
    modes: list[str],
) -> np.ndarray:
    result = frame
    if target and (result.shape[1], result.shape[0]) != target:
        result = cv2.resize(result, target, interpolation=cv2.INTER_CUBIC)
    if "denoise" in modes:
        result = cv2.bilateralFilter(result, 7, 50, 50)
    if "color" in modes:
        result = cv2.convertScaleAbs(result, alpha=1.08, beta=8)
    if "sharpen" in modes or "upscale" in modes:
        blurred = cv2.GaussianBlur(result, (0, 0), 2.0)
        result = cv2.addWeighted(result, 1.5, blurred, -0.5, 0)
    return result


def _resolve_target_size(width: int, height: int, config: dict) -> tuple[int, int]:
    modes = cfg(config, "enhance_modes", "enhanceModes", default=[])
    if not isinstance(modes, list):
        modes = []
    resolution = str(
        cfg(config, "output_resolution", "outputResolution", default="original") or "original"
    ).lower()

    tw, th = width, height
    if resolution == "1080p":
        tw, th = fit_to_box(width, height, 1920, 1080)
    elif resolution == "4k":
        tw, th = fit_to_box(width, height, 3840, 2160)
    elif "upscale" in modes:
        tw, th = width * 2, height * 2
    return ensure_even(tw), ensure_even(th)
