from __future__ import annotations

import hashlib
import json
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Mapping, TypedDict

from app.demo.scoring.detector import Detection, FrameDetections


class DetectionJson(TypedDict):
    class_name: str
    confidence: float
    x: float
    y: float
    width: float
    height: float


class FrameDetectionsJson(TypedDict):
    frame_idx: int
    persons: list[DetectionJson]
    balls: list[DetectionJson]
    rims: list[DetectionJson]
    shoots: list[DetectionJson]
    mades: list[DetectionJson]


@dataclass
class DetectionCache:
    video: str
    fps: float
    total_frames: int
    frames: list[FrameDetections] = field(default_factory=list)


def save_detections(cache_path: Path, cache: DetectionCache) -> None:
    payload = {
        "video": cache.video,
        "fps": cache.fps,
        "total_frames": cache.total_frames,
        "frames": [_frame_to_json(frame) for frame in cache.frames],
    }
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def load_detections(cache_path: Path) -> DetectionCache:
    payload = _require_mapping(json.loads(cache_path.read_text(encoding="utf-8")), "cache")
    frames = [_frame_from_json(item) for item in _require_list(payload.get("frames"), "frames")]
    return DetectionCache(
        video=_require_str(payload.get("video"), "video"),
        fps=_require_float(payload.get("fps"), "fps"),
        total_frames=_require_int(payload.get("total_frames"), "total_frames"),
        frames=frames,
    )


def make_cache_path(
    video_path: str,
    cache_dir: str = "output/cache",
    *,
    detect_interval: int | None = None,
) -> Path:
    cache_key = _build_cache_key(Path(video_path), detect_interval=detect_interval)
    return Path(cache_dir) / f"{cache_key}_detections.json"


def _frame_to_json(frame: FrameDetections) -> FrameDetectionsJson:
    return {
        "frame_idx": frame.frame_idx,
        "persons": [asdict(det) for det in frame.persons],
        "balls": [asdict(det) for det in frame.balls],
        "rims": [asdict(det) for det in frame.rims],
        "shoots": [asdict(det) for det in frame.shoots],
        "mades": [asdict(det) for det in frame.mades],
    }


def _frame_from_json(payload: object) -> FrameDetections:
    data = _require_mapping(payload, "frame")
    return FrameDetections(
        frame_idx=_require_int(data.get("frame_idx"), "frame_idx"),
        persons=_detections_from_json(data.get("persons"), "persons"),
        balls=_detections_from_json(data.get("balls"), "balls"),
        rims=_detections_from_json(data.get("rims"), "rims"),
        shoots=_detections_from_json(data.get("shoots"), "shoots"),
        mades=_detections_from_json(data.get("mades"), "mades"),
    )


def _detections_from_json(payload: object, field_name: str) -> list[Detection]:
    return [Detection(**_detection_from_json(item)) for item in _require_list(payload, field_name)]


def _detection_from_json(payload: object) -> DetectionJson:
    data = _require_mapping(payload, "detection")
    return {
        "class_name": _require_str(data.get("class_name"), "class_name"),
        "confidence": _require_float(data.get("confidence"), "confidence"),
        "x": _require_float(data.get("x"), "x"),
        "y": _require_float(data.get("y"), "y"),
        "width": _require_float(data.get("width"), "width"),
        "height": _require_float(data.get("height"), "height"),
    }


def _build_cache_key(video_path: Path, detect_interval: int | None = None) -> str:
    video_hash = _hash_video_file(video_path)
    interval = _normalize_detect_interval(detect_interval)
    return f"{video_hash}_d{interval}"


def _hash_video_file(video_path: Path) -> str:
    if not video_path.exists() or not video_path.is_file():
        return hashlib.sha1(str(video_path).encode("utf-8")).hexdigest()[:12]

    hasher = hashlib.sha1()
    with video_path.open("rb") as handle:
        while chunk := handle.read(1024 * 1024):
            hasher.update(chunk)
    return hasher.hexdigest()[:12]


def _normalize_detect_interval(value: int | None) -> int:
    try:
        interval = int(value or 1)
    except (TypeError, ValueError):
        return 1
    return max(1, interval)


def _require_mapping(value: object, field_name: str) -> Mapping[str, object]:
    if not isinstance(value, dict):
        raise ValueError(f"Invalid {field_name}: expected object")
    return value


def _require_list(value: object, field_name: str) -> list[object]:
    if not isinstance(value, list):
        raise ValueError(f"Invalid {field_name}: expected list")
    return value


def _require_str(value: object, field_name: str) -> str:
    if not isinstance(value, str):
        raise ValueError(f"Invalid {field_name}: expected str")
    return value


def _require_float(value: object, field_name: str) -> float:
    if not isinstance(value, (int, float)):
        raise ValueError(f"Invalid {field_name}: expected float")
    return float(value)


def _require_int(value: object, field_name: str) -> int:
    if not isinstance(value, int):
        raise ValueError(f"Invalid {field_name}: expected int")
    return value
