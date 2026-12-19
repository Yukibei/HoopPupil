"""滤镜特效与水印去除处理。"""

from __future__ import annotations

import tempfile
from pathlib import Path

import cv2
import numpy as np

from app.clip.frames import (
    as_float,
    cfg,
    merge_original_audio,
    process_frames,
    run_ffmpeg,
    video_meta,
)


def apply_effect(input_path: Path, output_path: Path, config: dict) -> Path:
    """对整段视频应用滤镜，可选添加片头片尾转场。"""
    with tempfile.TemporaryDirectory(prefix="ballshow_effect_") as tmp:
        temp_video = Path(tmp) / "effect_video.mp4"
        process_frames(
            input_path,
            temp_video,
            lambda frame: _color_filter(frame, config),
            None,
        )

        if cfg(config, "intro_outro", "introOutro", default=True):
            meta = video_meta(temp_video)
            duration = max(0.8, meta["duration"])
            fade_out_start = max(0.0, duration - 0.8)
            transition = str(cfg(config, "transition", default="fade") or "fade").lower()
            vf = _build_transition_filter(
                transition,
                duration,
                fade_out_start,
                meta["width"],
                meta["height"],
            )
            run_ffmpeg([
                "ffmpeg",
                "-y",
                "-i",
                str(temp_video),
                "-i",
                str(input_path),
                "-map",
                "0:v:0",
                "-map",
                "1:a?",
                "-vf",
                vf,
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "23",
                "-c:a",
                "aac",
                "-shortest",
                "-movflags",
                "+faststart",
                str(output_path),
            ])
        else:
            merge_original_audio(temp_video, input_path, output_path)
    return output_path


def remove_watermark(input_path: Path, output_path: Path, config: dict) -> Path:
    """对指定区域做 inpaint 去水印。"""
    with tempfile.TemporaryDirectory(prefix="ballshow_watermark_") as tmp:
        temp_video = Path(tmp) / "watermark_video.mp4"
        meta = video_meta(input_path)
        rects = _watermark_rectangles(meta["width"], meta["height"], config)

        def remove_mark(frame: np.ndarray) -> np.ndarray:
            mask = np.zeros(frame.shape[:2], dtype=np.uint8)
            for x, y, w, h in rects:
                cv2.rectangle(mask, (x, y), (x + w, y + h), 255, -1)
            radius = max(3, int((as_float(cfg(config, "watermark_strength", "watermarkStrength")) or 60) / 20))
            return cv2.inpaint(frame, mask, radius, cv2.INPAINT_TELEA)

        process_frames(input_path, temp_video, remove_mark, None)
        merge_original_audio(temp_video, input_path, output_path)
    return output_path


def _color_filter(frame: np.ndarray, config: dict) -> np.ndarray:
    """按 config.filter 名称应用色彩滤镜。"""
    name = str(cfg(config, "filter", default="none") or "none").lower()
    result = frame

    if name == "bw":
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        result = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)

    elif name == "warm":
        b, g, r = cv2.split(result)
        result = cv2.merge([b, cv2.add(g, 8), cv2.add(r, 18)])

    elif name == "cool":
        b, g, r = cv2.split(result)
        result = cv2.merge([cv2.add(b, 18), cv2.add(g, 6), r])

    elif name == "cinema":
        result = cv2.convertScaleAbs(result, alpha=1.15, beta=-8)
        b, g, r = cv2.split(result)
        result = cv2.merge([cv2.addWeighted(b, 1.15, b, 0, 0), g, r])

    elif name == "vintage":
        sepia = np.array(
            [
                [0.131, 0.534, 0.272],
                [0.168, 0.686, 0.349],
                [0.189, 0.769, 0.393],
            ],
            dtype=np.float32,
        )
        transformed = cv2.transform(result.astype(np.float32) / 255.0, sepia)
        result = np.clip(transformed * 255.0, 0, 255).astype(np.uint8)

    brightness = as_float(cfg(config, "brightness", default=0)) or 0
    sharpen = as_float(cfg(config, "sharpen", default=0)) or 0
    if brightness:
        result = cv2.convertScaleAbs(result, alpha=1.0, beta=brightness)
    if sharpen:
        blurred = cv2.GaussianBlur(result, (0, 0), 1.8)
        result = cv2.addWeighted(result, 1 + min(sharpen, 100) / 100, blurred, -min(sharpen, 100) / 100, 0)
    return result


def _watermark_rectangles(
    width: int,
    height: int,
    config: dict,
) -> list[tuple[int, int, int, int]]:
    """根据配置计算水印区域矩形列表。"""
    x = cfg(config, "x")
    y = cfg(config, "y")
    rw = cfg(config, "w", "width")
    rh = cfg(config, "h", "height")
    if all(v is not None for v in [x, y, rw, rh]):
        return [(int(x), int(y), int(rw), int(rh))]

    positions = cfg(config, "watermark_positions", "watermarkPositions", default=["top"]) or ["top"]
    if not isinstance(positions, list):
        positions = [positions]

    band_h = max(24, int(height * 0.12))
    band_w = max(24, int(width * 0.16))
    rects: list[tuple[int, int, int, int]] = []

    if "top" in positions:
        rects.append((0, 0, width, band_h))
    if "bottom" in positions:
        rects.append((0, max(0, height - band_h), width, band_h))
    if "left" in positions:
        rects.append((0, 0, band_w, height))
    if "right" in positions:
        rects.append((max(0, width - band_w), 0, band_w, height))
    if "center" in positions:
        cx = max(0, (width - band_w) // 2)
        cy = max(0, (height - band_h) // 2)
        rects.append((cx, cy, band_w, band_h))

    return rects or [(0, 0, width, band_h)]


def _build_transition_filter(
    transition: str,
    duration: float,
    fade_out_start: float,
    w: int,
    h: int,
) -> str:
    """根据转场类型构建 FFmpeg -vf 滤镜链。"""
    if transition == "slide":
        return (
            "crop=iw:ih:min(iw*(t/0.6)\\,iw):0:enable='lt(t,0.6)',"
            f"fade=t=out:st={fade_out_start:.3f}:d=0.8"
        )

    if transition == "zoom":
        return (
            "zoompan=z='if(lt(in_time,0.6),1+0.5*(0.6-in_time)/0.6,1)':"
            "x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
            f"d=1:s={w}x{h}:fps=30,"
            f"fade=t=out:st={fade_out_start:.3f}:d=0.8"
        )

    if transition == "dissolve":
        return (
            "fade=t=in:st=0:d=0.8,"
            f"fade=t=out:st={fade_out_start:.3f}:d=0.8,"
            "eq=brightness=0.03:saturation=0.95"
        )

    return f"fade=t=in:st=0:d=0.6,fade=t=out:st={fade_out_start:.3f}:d=0.8"
