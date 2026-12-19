"""个人集锦生成模块：纯 cv2 方案，无 ffmpeg 依赖。"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path

import cv2

from .result import PipelineResult

logger = logging.getLogger(__name__)


@dataclass
class HighlightResult:
    output_path: str
    total_duration_sec: float
    segment_count: int


@dataclass
class PersonSummary:
    person_id: int
    total_duration_sec: float
    segment_count: int
    first_crop_saved: bool


def list_persons(result: PipelineResult) -> list[PersonSummary]:
    summaries: list[PersonSummary] = []
    for pid, appearance in result.persons.items():
        total_frames = sum(end - start + 1 for start, end in appearance.intervals)
        duration = total_frames / result.fps if result.fps > 0 else 0.0
        summaries.append(PersonSummary(
            person_id=pid,
            total_duration_sec=duration,
            segment_count=len(appearance.intervals),
            first_crop_saved=appearance.first_crop is not None,
        ))
    summaries.sort(key=lambda item: item.total_duration_sec, reverse=True)
    return summaries


def _merge_overlapping(segments: list[tuple[float, float]]) -> list[tuple[float, float]]:
    if not segments:
        return []
    merged: list[tuple[float, float]] = [sorted(segments)[0]]
    for start_sec, end_sec in sorted(segments)[1:]:
        if start_sec <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end_sec))
        else:
            merged.append((start_sec, end_sec))
    return merged


def _frames_to_time_segments(
    intervals: list[tuple[int, int]],
    fps: float,
    duration: float,
    pad_sec: float,
    min_segment_sec: float,
) -> list[tuple[float, float]]:
    raw: list[tuple[float, float]] = []
    for start_frame, end_frame in intervals:
        start_sec = max(0.0, start_frame / fps - pad_sec)
        end_sec = min(duration, end_frame / fps + pad_sec)
        if end_sec - start_sec >= min_segment_sec:
            raw.append((start_sec, end_sec))
    return _merge_overlapping(raw)


def generate_personal_highlight(
    video_path: str,
    output_path: str,
    pipeline_result: PipelineResult,
    person_id: int,
    pad_sec: float = 1.0,
    min_segment_sec: float = 1.0,
) -> HighlightResult:
    """用 cv2 截取片段并拼接为集锦视频。"""
    if person_id not in pipeline_result.persons:
        raise ValueError(
            f"Person {person_id} not found. "
            f"Available: {list(pipeline_result.persons.keys())}"
        )

    appearance = pipeline_result.persons[person_id]
    fps = pipeline_result.fps
    duration = pipeline_result.total_frames / fps
    segments = _frames_to_time_segments(
        appearance.intervals, fps, duration, pad_sec, min_segment_sec,
    )
    if not segments:
        raise ValueError(f"Person {person_id} has no valid segments.")

    output = Path(output_path)
    output.parent.mkdir(parents=True, exist_ok=True)
    logger.info("Person %d: %d segments, generating highlight...", person_id, len(segments))

    cap = cv2.VideoCapture(video_path)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    writer = cv2.VideoWriter(
        str(output), cv2.VideoWriter_fourcc(*"mp4v"), fps, (width, height),
    )

    for seg_idx, (start_sec, end_sec) in enumerate(segments):
        start_frame = int(start_sec * fps)
        end_frame = int(end_sec * fps)
        cap.set(cv2.CAP_PROP_POS_FRAMES, start_frame)
        for _ in range(end_frame - start_frame):
            ok, frame = cap.read()
            if not ok:
                break
            writer.write(frame)
        logger.info("  Segment %d: %.1fs - %.1fs (%d frames)",
                     seg_idx + 1, start_sec, end_sec, end_frame - start_frame)

    cap.release()
    writer.release()

    total_dur = sum(e - s for s, e in segments)
    logger.info("Highlight saved: %s (%.1fs, %d segments)", output, total_dur, len(segments))
    return HighlightResult(str(output), total_dur, len(segments))
