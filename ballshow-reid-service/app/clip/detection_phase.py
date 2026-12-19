from __future__ import annotations

import time
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

import cv2

from app.demo.scoring.cache import DetectionCache, make_cache_path, save_detections
from app.demo.scoring.detector import FrameDetections


@dataclass(frozen=True)
class DetectionSamplingStats:
    total_frames: int
    sampled_frames: int
    detect_interval: int


@dataclass(frozen=True)
class DetectionPhaseResult:
    cache_path: Path
    fps: float
    total_frames: int
    sampled_frames: int
    detect_interval: int


class _EmptyBasketballDetector:
    """检测后端不可用时的空检测器，保留后续补片链路。"""

    def detect_frame(
        self,
        frame: object,
        frame_idx: int = 0,
    ) -> FrameDetections:
        return FrameDetections(frame_idx=frame_idx)


def normalize_detect_interval(value: object | None) -> int:
    try:
        interval = int(value or 1)
    except (TypeError, ValueError):
        return 1
    return max(1, interval)


def collect_frame_detections(
    frames: list[object],
    detector: object,
    detect_interval: int | None = None,
) -> tuple[list[FrameDetections], DetectionSamplingStats]:
    interval = normalize_detect_interval(detect_interval)
    sampled_frames = 0
    results: list[FrameDetections] = []

    for frame_idx, frame in enumerate(frames):
        if frame_idx % interval == 0:
            results.append(detector.detect_frame(frame, frame_idx))
            sampled_frames += 1
            continue
        results.append(FrameDetections(frame_idx=frame_idx))

    return results, DetectionSamplingStats(
        total_frames=len(results),
        sampled_frames=sampled_frames,
        detect_interval=interval,
    )


def build_detection_cache(
    video_path: str,
    cache_dir: str,
    detector: object,
    detect_interval: int | None = None,
    progress_callback: Callable[[int, int, float, DetectionSamplingStats], None] | None = None,
) -> DetectionPhaseResult:
    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 10.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    interval = normalize_detect_interval(detect_interval)
    cache_path = make_cache_path(video_path, cache_dir, detect_interval=interval)

    started_at = time.time()
    frame_idx = 0
    sampled_frames = 0
    frames: list[FrameDetections] = []

    while True:
        ok, frame = cap.read()
        if not ok:
            break

        if frame_idx % interval == 0:
            frames.append(detector.detect_frame(frame, frame_idx))
            sampled_frames += 1
        else:
            frames.append(FrameDetections(frame_idx=frame_idx))

        frame_idx += 1
        if progress_callback is not None and frame_idx % 50 == 0:
            elapsed = time.time() - started_at
            progress_callback(
                frame_idx,
                total_frames,
                frame_idx / max(elapsed, 1e-6),
                DetectionSamplingStats(
                    total_frames=frame_idx,
                    sampled_frames=sampled_frames,
                    detect_interval=interval,
                ),
            )

    cap.release()

    cache = DetectionCache(
        video=video_path,
        fps=float(fps),
        total_frames=total_frames,
        frames=frames,
    )
    save_detections(cache_path, cache)
    return DetectionPhaseResult(
        cache_path=cache_path,
        fps=float(fps),
        total_frames=total_frames,
        sampled_frames=sampled_frames,
        detect_interval=interval,
    )


def build_empty_detection_cache(
    video_path: str,
    cache_dir: str,
    detect_interval: int | None = None,
    progress_callback: Callable[[int, int, float, DetectionSamplingStats], None] | None = None,
) -> DetectionPhaseResult:
    """构建全空检测缓存，让后续 motion fallback 继续工作。"""

    return build_detection_cache(
        video_path=video_path,
        cache_dir=cache_dir,
        detector=_EmptyBasketballDetector(),
        detect_interval=detect_interval,
        progress_callback=progress_callback,
    )
