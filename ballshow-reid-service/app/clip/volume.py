"""前端 0-1 音量与 FFmpeg 音量比例转换。"""

from __future__ import annotations


def volume_ratio(value: object, fallback: float) -> float:
    if value is None:
        return fallback
    try:
        raw = float(value)
    except (TypeError, ValueError):
        return fallback
    if raw <= 1.0:
        return max(0.0, min(1.0, raw))
    return max(0.0, min(100.0, raw)) / 100.0


def volume_percent(value: object, fallback: int) -> int:
    return int(round(volume_ratio(value, fallback / 100.0) * 100))
