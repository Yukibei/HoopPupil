"""AI 子功能的片段范围裁剪。"""

from __future__ import annotations

import tempfile
from contextlib import contextmanager
from pathlib import Path

from app.clip.frames import as_float, run_ffmpeg, video_meta


@contextmanager
def scoped_clip_source(source: Path, config: dict):
    bounds = _resolve_bounds(config, video_meta(source)["duration"])
    if bounds is None:
        yield source
        return

    start, end = bounds
    with tempfile.TemporaryDirectory(prefix="ballshow_scope_") as tmp:
        scoped = Path(tmp) / "scoped_source.mp4"
        run_ffmpeg([
            "ffmpeg",
            "-y",
            "-ss",
            f"{start:.3f}",
            "-to",
            f"{end:.3f}",
            "-i",
            str(source),
            "-map",
            "0:v:0",
            "-map",
            "0:a?",
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "23",
            "-c:a",
            "aac",
            "-movflags",
            "+faststart",
            str(scoped),
        ])
        yield scoped


def _resolve_bounds(config: dict, duration: float) -> tuple[float, float] | None:
    start = as_float(
        config.get("start_time")
        or config.get("startTime")
        or config.get("sourceStartSec")
        or config.get("startSec")
    )
    end = as_float(
        config.get("end_time")
        or config.get("endTime")
        or config.get("sourceEndSec")
        or config.get("endSec")
    )
    if start is None or end is None:
        start, end = _bounds_from_first_segment(config)
    if start is None or end is None:
        return None
    start = _clamp(start, duration)
    end = _clamp(end, duration)
    if end - start < 0.4 or (start <= 0 and end >= duration - 0.1):
        return None
    return start, end


def _bounds_from_first_segment(config: dict) -> tuple[float | None, float | None]:
    segments = config.get("segments")
    if not isinstance(segments, list) or not segments or not isinstance(segments[0], dict):
        return None, None
    first = segments[0]
    return (
        as_float(first.get("start_sec") or first.get("startSec")),
        as_float(first.get("end_sec") or first.get("endSec")),
    )


def _clamp(value: float, duration: float) -> float:
    return max(0.0, min(float(duration), float(value)))
