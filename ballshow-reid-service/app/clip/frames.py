"""帧级处理引擎、视频元数据读取、FFmpeg 调用封装."""

from __future__ import annotations

import math
import os
import subprocess
import tempfile
from pathlib import Path
from typing import Callable

import cv2
import numpy as np


def video_meta(input_path: Path) -> dict[str, float | int]:
    """读取视频基本元数据（fps / 帧数 / 宽高 / 时长）."""
    cap = cv2.VideoCapture(str(input_path))
    if not cap.isOpened():
        raise RuntimeError(f"Unable to open video: {input_path}")
    try:
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
    finally:
        cap.release()
    duration = frame_count / fps if fps > 0 else 0.0
    return {
        "fps": fps,
        "frame_count": frame_count,
        "width": width,
        "height": height,
        "duration": duration,
    }


def process_frames(
    input_path: Path,
    temp_video: Path,
    transform: Callable[[np.ndarray], np.ndarray],
    target_size: tuple[int, int] | None,
) -> None:
    """逐帧应用 *transform* 并写入临时视频（无音轨）."""
    cap = cv2.VideoCapture(str(input_path))
    if not cap.isOpened():
        raise RuntimeError(f"Unable to open video: {input_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
    if width <= 0 or height <= 0:
        cap.release()
        raise RuntimeError(f"Invalid video size: {input_path}")

    out_w, out_h = target_size or (width, height)
    out_w, out_h = ensure_even(out_w), ensure_even(out_h)
    writer = cv2.VideoWriter(
        str(temp_video), cv2.VideoWriter_fourcc(*"mp4v"), fps, (out_w, out_h),
    )

    try:
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            transformed = transform(frame)
            if transformed.shape[1] != out_w or transformed.shape[0] != out_h:
                transformed = cv2.resize(transformed, (out_w, out_h), interpolation=cv2.INTER_CUBIC)
            writer.write(transformed)
    finally:
        cap.release()
        writer.release()


def merge_original_audio(temp_video: Path, source_video: Path, output_path: Path) -> None:
    """将原视频的音轨合并到处理后的纯视频中."""
    run_ffmpeg([
        "ffmpeg", "-y",
        "-i", str(temp_video),
        "-i", str(source_video),
        "-map", "0:v:0", "-map", "1:a?",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
        "-c:a", "aac", "-shortest", "-movflags", "+faststart",
        str(output_path),
    ])


def has_audio_stream(input_path: Path) -> bool:
    """检测视频是否包含音频流."""
    try:
        result = subprocess.run(
            [
                "ffprobe", "-v", "error",
                "-select_streams", "a",
                "-show_entries", "stream=index",
                "-of", "csv=p=0",
                str(input_path),
            ],
            check=False, capture_output=True, text=True,
        )
    except FileNotFoundError:
        return False
    return bool(result.stdout.strip())


def detect_highlight_segments(
    input_path: Path, clip_count: int, segment_length: float,
) -> list[tuple[float, float]]:
    """帧差法检测精彩片段（返回 [(start_sec, end_sec), ...] 列表）."""
    cap = cv2.VideoCapture(str(input_path))
    if not cap.isOpened():
        raise RuntimeError(f"Unable to open video: {input_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    duration = frame_count / fps if fps > 0 else 0.0
    sample_stride = max(1, int(fps // 2))
    frame_index = 0
    last_gray: np.ndarray | None = None
    scored: list[tuple[float, float]] = []

    try:
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            if frame_index % sample_stride == 0:
                gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                if last_gray is not None:
                    diff_score = float(cv2.absdiff(gray, last_gray).mean())
                    scored.append((frame_index / fps, diff_score))
                last_gray = gray
            frame_index += 1
    finally:
        cap.release()

    scored.sort(key=lambda item: item[1], reverse=True)
    segments: list[tuple[float, float]] = []
    min_gap = max(2.0, segment_length / 2)

    for center_sec, _ in scored:
        if len(segments) >= max(1, clip_count):
            break
        if any(abs(center_sec - ((s + e) / 2)) < min_gap for s, e in segments):
            continue
        start_sec = max(0.0, center_sec - 1.0)
        end_sec = min(duration, start_sec + segment_length)
        if end_sec - start_sec >= 1.0:
            segments.append((start_sec, end_sec))

    segments.sort(key=lambda item: item[0])
    return segments


# ── 工具函数 ──────────────────────────────────────────────

def run_ffmpeg(command: list[str], *, timeout: float | None = None) -> None:
    try:
        subprocess.run(command, check=True, capture_output=True, text=True, env=_build_ffmpeg_env(), timeout=timeout)
    except FileNotFoundError as exc:
        raise RuntimeError("ffmpeg/ffprobe is not installed or not in PATH") from exc
    except subprocess.CalledProcessError as exc:
        stderr = (exc.stderr or "").strip()
        raise RuntimeError(stderr or "ffmpeg command failed") from exc


def ensure_even(value: int) -> int:
    return value if value % 2 == 0 else value + 1


def fit_to_box(width: int, height: int, max_w: int, max_h: int) -> tuple[int, int]:
    scale = min(max_w / max(width, 1), max_h / max(height, 1))
    return max(2, int(width * scale)), max(2, int(height * scale))


def escape_filter_path(path: Path) -> str:
    return str(path).replace("\\", "/").replace(":", "\\:").replace("'", "\\'")


def format_srt_time(seconds: float) -> str:
    seconds = max(0.0, seconds)
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = int(seconds % 60)
    ms = int(round((seconds - math.floor(seconds)) * 1000))
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def cfg(config: dict, *keys, default=None):
    """从 config 中按优先级取值."""
    for key in keys:
        if key in config:
            return config[key]
    return default


def as_float(value) -> float | None:
    if value is None or value == "":
        return None
    return float(value)


def _build_ffmpeg_env() -> dict[str, str]:
    env = os.environ.copy()
    fontconfig_file = _ensure_fontconfig_file()
    if fontconfig_file is None:
        return env
    env.setdefault("FONTCONFIG_FILE", str(fontconfig_file))
    env.setdefault("FONTCONFIG_PATH", str(fontconfig_file.parent))
    return env


def _ensure_fontconfig_file() -> Path | None:
    font_dirs = [str(path).replace("\\", "/") for path in _font_directories()]
    if not font_dirs:
        return None

    runtime_dir = Path(tempfile.gettempdir()) / "ballshow_fontconfig"
    runtime_dir.mkdir(parents=True, exist_ok=True)
    cache_dir = runtime_dir / "cache"
    cache_dir.mkdir(parents=True, exist_ok=True)
    config_path = runtime_dir / "fonts.conf"

    config_xml = _render_fontconfig_xml(font_dirs, str(cache_dir).replace("\\", "/"))
    if not config_path.exists() or config_path.read_text(encoding="utf-8") != config_xml:
        config_path.write_text(config_xml, encoding="utf-8")
    return config_path


def _font_directories() -> list[Path]:
    candidates: list[Path] = []
    windir = os.environ.get("WINDIR", "").strip()
    if windir:
        candidates.append(Path(windir) / "Fonts")

    candidates.extend([
        Path("/usr/share/fonts"),
        Path("/usr/local/share/fonts"),
        Path.home() / ".fonts",
    ])

    unique_dirs: list[Path] = []
    seen: set[str] = set()
    for item in candidates:
        resolved = str(item)
        if resolved in seen or not item.exists() or not item.is_dir():
            continue
        seen.add(resolved)
        unique_dirs.append(item)
    return unique_dirs


def _render_fontconfig_xml(font_dirs: list[str], cache_dir: str) -> str:
    directories = "\n".join(f"  <dir>{font_dir}</dir>" for font_dir in font_dirs)
    return (
        "<?xml version=\"1.0\"?>\n"
        "<!DOCTYPE fontconfig SYSTEM \"fonts.dtd\">\n"
        "<fontconfig>\n"
        f"{directories}\n"
        f"  <cachedir>{cache_dir}</cachedir>\n"
        "</fontconfig>\n"
    )
