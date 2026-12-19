"""得分集锦 Pipeline：检测+跟踪+ReID+篮球检测+进球判定 → 生成集锦。"""
from __future__ import annotations

import logging
import tempfile
from dataclasses import dataclass
from pathlib import Path

from app.clip.frames import run_ffmpeg

from .scorer import ScoreEvent

logger = logging.getLogger(__name__)
REFERENCE_MATCH_PAD_SEC = 1.0
# 允许一次抽帧漏检后的时间窗重新并回同一攻防回合。
REFERENCE_GAP_MERGE_SEC = 2.4
REFERENCE_ATTACK_PAD_BEFORE_SEC = 5.6
REFERENCE_POST_SCORE_SEC = 1.2
REFERENCE_MIN_SEGMENT_SEC = 7.0
REFERENCE_MAX_SEGMENT_SEC = 8.4
# 集锦总时长不足时的最大扩展 pad（秒）
_MIN_TOTAL_DURATION_SEC = 15.0
_EXPAND_PAD_MAX = 10.0
# 单片段最小时长（秒）
_SINGLE_SEGMENT_MIN_SEC = 8.0


@dataclass
class ScoringHighlightResult:
    """得分集锦结果。"""
    output_path: str
    total_duration_sec: float
    segment_count: int
    score_events: list[ScoreEvent]


def limit_score_events(
    score_events: list[ScoreEvent],
    clip_count: int | None = None,
) -> list[ScoreEvent]:
    """按优先级挑选进入集锦的事件，并保持时间顺序。"""
    if clip_count is None or clip_count <= 0 or len(score_events) <= clip_count:
        return list(score_events)

    ranked = sorted(
        score_events,
        key=lambda event: (-_event_priority(event), -event.confidence, event.frame_idx),
    )
    return sorted(ranked[:clip_count], key=lambda event: event.frame_idx)


def generate_scoring_highlight(
    video_path: str,
    output_path: str,
    score_events: list[ScoreEvent],
    fps: float,
    total_frames: int,
    person_id: int | None = None,
    pad_before_sec: float = 6.0,
    pad_after_sec: float = 3.0,
    reference_segments: list[dict[str, object]] | None = None,
) -> ScoringHighlightResult:
    """根据得分事件生成集锦视频。

    person_id: 指定球员则只取该球员的得分，None 则取所有得分。
    """
    events = score_events
    if person_id is not None:
        events = [e for e in events if e.person_id == person_id]

    if not events:
        label = f"Person {person_id}" if person_id else "any person"
        raise ValueError(f"No score events found for {label}.")

    duration = total_frames / fps
    reference_windows = _merge_reference_segments(reference_segments)
    segments = _events_to_segments(
        events,
        fps,
        duration,
        pad_before_sec,
        pad_after_sec,
        reference_windows,
    )

    # ── 最小总时长保障：如果总时长不足，自动扩大 pad ──
    total_seg_dur = sum(e - s for s, e in segments)
    if total_seg_dur < _MIN_TOTAL_DURATION_SEC and pad_before_sec < _EXPAND_PAD_MAX:
        expanded_pad = min(_EXPAND_PAD_MAX, pad_before_sec + 4.0)
        expanded_after = min(pad_after_sec + 2.0, 5.0)
        logger.info(
            "集锦总时长 %.1fs < %.1fs，扩展 pad: before=%.1f→%.1f after=%.1f→%.1f",
            total_seg_dur, _MIN_TOTAL_DURATION_SEC,
            pad_before_sec, expanded_pad, pad_after_sec, expanded_after,
        )
        segments = _events_to_segments(
            events, fps, duration, expanded_pad, expanded_after, reference_windows,
        )

    # ── 单片段扩展：只有 1 段且太短时，扩展为包含完整控球过程 ──
    if len(segments) == 1:
        start, end = segments[0]
        if end - start < _SINGLE_SEGMENT_MIN_SEC:
            expand = _SINGLE_SEGMENT_MIN_SEC - (end - start)
            start = max(0.0, start - expand * 0.7)
            end = min(duration, end + expand * 0.3)
            segments = [(start, end)]
            logger.info("单片段扩展: %.1fs - %.1fs (%.1fs)", start, end, end - start)

    logger.info("Scoring highlight: %d events -> %d segments", len(events), len(segments))

    out = Path(output_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    _render_highlight_segments(video_path, out, segments)

    total_dur = sum(e - s for s, e in segments)
    logger.info("Scoring highlight saved: %s (%.1fs)", out, total_dur)
    return ScoringHighlightResult(str(out), total_dur, len(segments), events)


def _render_highlight_segments(
    video_path: str,
    output_path: Path,
    segments: list[tuple[float, float]],
) -> None:
    with tempfile.TemporaryDirectory(prefix="ballshow_scoring_") as tmp:
        tmp_dir = Path(tmp)
        segment_files: list[Path] = []
        for index, (start_sec, end_sec) in enumerate(segments, start=1):
            segment_path = tmp_dir / f"segment_{index}.mp4"
            run_ffmpeg([
                "ffmpeg",
                "-y",
                "-ss",
                f"{start_sec:.3f}",
                "-to",
                f"{end_sec:.3f}",
                "-i",
                video_path,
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
                str(segment_path),
            ])
            logger.info("  Segment %d: %.1fs - %.1fs", index, start_sec, end_sec)
            segment_files.append(segment_path)

        concat_path = tmp_dir / "concat.txt"
        concat_path.write_text(
            "\n".join(f"file '{segment_file.as_posix()}'" for segment_file in segment_files),
            encoding="utf-8",
        )
        run_ffmpeg([
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_path),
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
            str(output_path),
        ])


def _event_priority(event: ScoreEvent) -> int:
    if event.level.value == "strong":
        return 2
    if event.level.value == "medium":
        return 1
    return 0


def _events_to_segments(
    events: list[ScoreEvent],
    fps: float,
    duration: float,
    pad_before: float,
    pad_after: float,
    reference_segments: list[tuple[float, float]],
) -> list[tuple[float, float]]:
    """将得分事件转为时间段并合并重叠。"""
    raw: list[tuple[float, float]] = []
    for event in events:
        start, end = _resolve_event_segment(
            event,
            duration,
            pad_before,
            pad_after,
            reference_segments,
        )
        if end - start >= 1.0:
            raw.append((start, end))

    if not raw:
        return []

    merged: list[tuple[float, float]] = [sorted(raw)[0]]
    for start, end in sorted(raw)[1:]:
        if start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end))
        else:
            merged.append((start, end))
    return merged


def _resolve_event_segment(
    event: ScoreEvent,
    duration: float,
    pad_before: float,
    pad_after: float,
    reference_segments: list[tuple[float, float]],
) -> tuple[float, float]:
    base_start = max(0.0, event.time_sec - pad_before)
    base_end = min(duration, event.time_sec + pad_after)
    reference = _find_reference_segment(event.time_sec, reference_segments)
    if reference is None:
        return base_start, base_end

    # 命中目标球员参考时间线时，按“得分事件中心的单次进攻窗口”裁切，
    # 不能直接沿用整段出场时间线，否则容易把对手回合一起带进成片。
    start = max(0.0, event.time_sec - REFERENCE_ATTACK_PAD_BEFORE_SEC)
    end = min(duration, event.time_sec + REFERENCE_POST_SCORE_SEC)
    start, end = _ensure_min_duration(start, end, duration, event.time_sec)
    if end - start > REFERENCE_MAX_SEGMENT_SEC:
        overflow = end - start - REFERENCE_MAX_SEGMENT_SEC
        start += overflow
    logger.info(
        "Resolved event window by attack-centered reference: time=%.1fs start=%.1fs end=%.1fs ref=(%.1f, %.1f)",
        event.time_sec,
        start,
        end,
        reference[0],
        reference[1],
    )
    return start, end


def _find_reference_segment(
    event_time_sec: float,
    reference_segments: list[tuple[float, float]],
) -> tuple[float, float] | None:
    for start, end in reference_segments:
        if start - REFERENCE_MATCH_PAD_SEC <= event_time_sec <= end + REFERENCE_MATCH_PAD_SEC:
            return (start, end)
    return None


def _merge_reference_segments(
    reference_segments: list[dict[str, object]] | None,
) -> list[tuple[float, float]]:
    segments = sorted(_normalize_reference_segments(reference_segments))
    if not segments:
        return []

    merged = [segments[0]]
    for start, end in segments[1:]:
        prev_start, prev_end = merged[-1]
        if start <= prev_end + REFERENCE_GAP_MERGE_SEC:
            merged[-1] = (prev_start, max(prev_end, end))
            continue
        merged.append((start, end))
    return merged


def _normalize_reference_segments(
    reference_segments: list[dict[str, object]] | None,
) -> list[tuple[float, float]]:
    normalized: list[tuple[float, float]] = []
    for item in reference_segments or []:
        if not isinstance(item, dict):
            continue
        start = _read_time_value(item, "start_sec", "startSec")
        end = _read_time_value(item, "end_sec", "endSec")
        if start is None or end is None or end <= start:
            continue
        normalized.append((start, end))
    return normalized


def _read_time_value(item: dict[str, object], *keys: str) -> float | None:
    for key in keys:
        if key not in item:
            continue
        try:
            return float(item[key])
        except (TypeError, ValueError):
            return None
    return None


def _ensure_min_duration(
    start: float,
    end: float,
    duration: float,
    event_time_sec: float,
) -> tuple[float, float]:
    current = end - start
    if current >= REFERENCE_MIN_SEGMENT_SEC:
        return start, end
    missing = REFERENCE_MIN_SEGMENT_SEC - current
    before_extra = missing * 0.78
    after_extra = missing - before_extra
    start = max(0.0, min(start, event_time_sec) - before_extra)
    end = min(duration, max(end, event_time_sec) + after_extra)
    if end - start >= REFERENCE_MIN_SEGMENT_SEC:
        return start, end
    if start <= 0.0:
        end = min(duration, start + REFERENCE_MIN_SEGMENT_SEC)
    elif end >= duration:
        start = max(0.0, end - REFERENCE_MIN_SEGMENT_SEC)
    return start, end
