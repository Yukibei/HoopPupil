"""Video clip processor entrypoint."""

from __future__ import annotations

import tempfile
import uuid
from pathlib import Path

from app.clip.audio import add_bgm, burn_subtitle
from app.clip.effects import apply_effect, remove_watermark
from app.clip.enhance import enhance_video
from app.clip.frames import (
    as_float,
    cfg,
    detect_highlight_segments,
    run_ffmpeg,
    video_meta,
)
from app.clip.postprocess_chain import apply_trim_postprocess
from app.clip.scope import scoped_clip_source

VIDEO_EXTENSIONS = {".mp4", ".avi", ".mov", ".mkv", ".webm"}
SUPPORTED_CLIP_TYPES = {"trim", "effect", "bgm", "subtitle", "watermark", "enhance"}

_DELEGATED = {
    "effect": apply_effect,
    "bgm": add_bgm,
    "subtitle": burn_subtitle,
    "watermark": remove_watermark,
    "enhance": enhance_video,
}


class VideoClipProcessor:
    """Unified entry for clip features."""

    def process(
        self,
        clip_type: str,
        input_path: str | Path,
        output_dir: str | Path,
        config: dict | None = None,
    ) -> Path | dict[str, object]:
        clip_type = (clip_type or "").strip().lower()
        if clip_type not in SUPPORTED_CLIP_TYPES:
            raise ValueError(f"Unsupported clip_type: {clip_type}")

        source = Path(input_path)
        if not source.exists():
            raise FileNotFoundError(f"Input video does not exist: {source}")
        if source.suffix.lower() not in VIDEO_EXTENSIONS:
            raise ValueError(f"Unsupported video extension: {source.suffix}")

        out_dir = Path(output_dir)
        out_dir.mkdir(parents=True, exist_ok=True)
        output = out_dir / f"{source.stem}_{clip_type}_{uuid.uuid4().hex[:8]}.mp4"
        options = config or {}

        if clip_type in _DELEGATED:
            with scoped_clip_source(source, options) as scoped_source:
                return _DELEGATED[clip_type](scoped_source, output, options)

        handler = getattr(self, clip_type)
        return handler(source, output, options)

    def trim(self, input_path: Path, output_path: Path, config: dict) -> Path | dict[str, object]:
        meta = video_meta(input_path)
        duration = meta["duration"]
        manual_segments = _resolve_manual_segments(config, duration)
        if manual_segments:
            rendered = _render_trim_segments(input_path, output_path, manual_segments)
            final = apply_trim_postprocess(rendered, config)
            return {
                "output_path": str(final),
                "events": _build_segment_events(manual_segments),
                "segment_count": len(manual_segments),
                "duration_sec": round(
                    sum(seg["end"] - seg["start"] for seg in manual_segments), 3
                ),
                "phase": "clipping",
            }

        mode = cfg(config, "mode", default="auto")
        if mode in {"segments", "manual"}:
            raise ValueError("No valid segments to render")
        if mode == "auto" and not cfg(config, "start_time", "startTime"):
            return self._trim_scoring(input_path, output_path.parent, config)

        start_t = as_float(cfg(config, "start_time", "startTime"))
        end_t = as_float(cfg(config, "end_time", "endTime"))

        if start_t is not None and end_t is not None and end_t > start_t:
            segments = [_simple_segment(max(0.0, start_t), min(duration, end_t))]
        else:
            count = int(cfg(config, "clip_count", "clipCount", default=3) or 3)
            seg_len = as_float(cfg(config, "segment_length", default=4.0)) or 4.0
            tuple_segments = detect_highlight_segments(input_path, count, seg_len)
            if not tuple_segments:
                tuple_segments = [(0.0, min(duration, max(3.0, seg_len)))]
            segments = [_simple_segment(s, e) for s, e in tuple_segments]
        return apply_trim_postprocess(_render_trim_segments(input_path, output_path, segments), config)

    def _trim_scoring(self, input_path: Path, output_dir: Path, config: dict[str, object]) -> dict[str, object]:
        """Scoring highlight mode via scoring pipeline."""
        from app.clip.scoring_adapter import process_scoring

        result = process_scoring(input_path, output_dir, config)
        return {
            "output_path": result.output_path,
            "events": result.events,
            "segment_count": result.segment_count,
            "duration_sec": result.duration_sec,
            "cache_path": result.cache_path,
            "phase": result.phase,
        }

def _simple_segment(start: float, end: float) -> dict:
    """构造无元数据的简单 segment(用于 auto highlight / 显式 start_time 路径)。"""
    return {"start": float(start), "end": float(end), "speed": 1.0}


def _resolve_manual_segments(config: dict, duration: float) -> list[dict]:
    """解析前端/后端传入的 segments 列表,统一为 dict 格式。

    支持两种字段格式:
    1. 旧格式:start_sec/startSec/start_time/startTime + end_sec/endSec/end_time/endTime
    2. 新格式(工作室模式):time_sec/timeSec + pre_sec/preSec + post_sec/postSec
       由后端 ClipTaskConfigSupport.eventsToSegments 输出,事件中心 ± 前后秒数

    元数据透传字段(可选):speed / title / person_id / transition_after / frame_idx
    """
    raw_segments = config.get("segments")
    if not isinstance(raw_segments, list):
        return []

    segments: list[dict] = []
    for item in raw_segments:
        if not isinstance(item, dict):
            continue

        start, end = _resolve_segment_bounds(item, duration)
        if start is None or end is None:
            continue
        if end - start < 0.4:
            continue

        segment: dict = {
            "start": start,
            "end": end,
            "speed": as_float(item.get("speed")) or 1.0,
        }
        # 元数据透传(供合成产物 events 输出 / 后续字幕烧录使用)
        for src_key, dst_key in (
            ("title", "title"),
            ("person_id", "person_id"),
            ("personId", "person_id"),
            ("transition_after", "transition_after"),
            ("transitionAfter", "transition_after"),
            ("frame_idx", "frame_idx"),
            ("frameIdx", "frame_idx"),
        ):
            value = item.get(src_key)
            if value is not None and dst_key not in segment:
                segment[dst_key] = value
        segments.append(segment)

    if not segments:
        return []

    # 只合并真正重叠的区间,保留用户主动切开的相邻片段元数据。
    segments.sort(key=lambda s: s["start"])
    merged: list[dict] = [segments[0]]
    for seg in segments[1:]:
        last = merged[-1]
        if seg["start"] < last["end"]:
            last["end"] = max(last["end"], seg["end"])
            continue
        merged.append(seg)
    return merged


def _resolve_segment_bounds(item: dict, duration: float) -> tuple[float | None, float | None]:
    """从 segment dict 推导 [start, end] 区间.

    优先级:
    1. 显式 start/end 对(start_sec/startSec/start_time/startTime + end_sec/endSec/end_time/endTime)
    2. time_sec + pre_sec/post_sec (工作室模式)
    """
    start = as_float(cfg(item, "start_sec", "startSec", "start_time", "startTime"))
    end = as_float(cfg(item, "end_sec", "endSec", "end_time", "endTime"))
    if start is not None and end is not None:
        return _clamp(start, duration), _clamp(end, duration)

    # 工作室模式:事件中心 ± 前后秒数
    center = as_float(cfg(item, "time_sec", "timeSec"))
    if center is None:
        return None, None
    pre = as_float(cfg(item, "pre_sec", "preSec"))
    post = as_float(cfg(item, "post_sec", "postSec"))
    pre = pre if pre is not None else 2.0
    post = post if post is not None else 1.5
    return _clamp(center - pre, duration), _clamp(center + post, duration)


def _clamp(value: float, duration: float) -> float:
    return max(0.0, min(duration, float(value)))


def _build_segment_events(segments: list[dict]) -> list[dict[str, object]]:
    """把内部 segment dict 转为对外 events JSON。"""
    events: list[dict[str, object]] = []
    for index, seg in enumerate(segments, start=1):
        event: dict[str, object] = {
            "index": index,
            "start_sec": round(seg["start"], 3),
            "end_sec": round(seg["end"], 3),
            "duration_sec": round(seg["end"] - seg["start"], 3),
            "is_highlight": True,
        }
        if seg.get("speed", 1.0) != 1.0:
            event["speed"] = round(float(seg["speed"]), 3)
        for key in ("title", "person_id", "transition_after", "frame_idx"):
            if seg.get(key) is not None:
                event[key] = seg[key]
        events.append(event)
    return events


def _render_trim_segments(
    input_path: Path,
    output_path: Path,
    segments: list[dict],
) -> Path:
    """按 segment dict 切片并拼接.

    若 segment 含 speed != 1.0,使用 setpts/atempo 调速.
    """
    with tempfile.TemporaryDirectory(prefix="ballshow_trim_") as tmp:
        tmp_dir = Path(tmp)
        seg_files: list[Path] = []
        for idx, seg in enumerate(segments, 1):
            ss = float(seg["start"])
            to = float(seg["end"])
            speed = float(seg.get("speed") or 1.0)
            seg_path = tmp_dir / f"segment_{idx}.mp4"

            cmd = [
                "ffmpeg", "-y", "-ss", f"{ss:.3f}", "-to", f"{to:.3f}",
                "-i", str(input_path),
            ]
            if abs(speed - 1.0) < 1e-3:
                cmd += [
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
                    "-c:a", "aac", "-movflags", "+faststart",
                    str(seg_path),
                ]
            else:
                # setpts 控制视频速率(< 1.0 加速 / > 1.0 减速),atempo 同步音频
                # atempo 单次取值 [0.5, 2.0],超出范围用本次保留范围(满足 0.5x-2x 篮球场景需求)
                video_pts = max(0.05, min(20.0, 1.0 / speed))
                audio_tempo = max(0.5, min(2.0, speed))
                cmd += [
                    "-filter_complex",
                    f"[0:v]setpts={video_pts:.4f}*PTS[v];[0:a]atempo={audio_tempo:.4f}[a]",
                    "-map", "[v]", "-map", "[a]",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
                    "-c:a", "aac", "-movflags", "+faststart",
                    str(seg_path),
                ]
            run_ffmpeg(cmd)
            seg_files.append(seg_path)

        concat = tmp_dir / "concat.txt"
        concat.write_text(
            "\n".join(f"file '{segment_file.as_posix()}'" for segment_file in seg_files),
            encoding="utf-8",
        )
        run_ffmpeg([
            "ffmpeg", "-y", "-f", "concat", "-safe", "0",
            "-i", str(concat),
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
            "-c:a", "aac", "-movflags", "+faststart",
            str(output_path),
        ])
    return output_path
