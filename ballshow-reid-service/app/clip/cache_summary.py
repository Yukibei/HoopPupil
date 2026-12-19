from __future__ import annotations

from pathlib import Path

from app.demo.scoring.cache import load_detections


def cache_has_scoring_signals(cache_path: str | Path) -> bool:
    """检测 cache 是否包含足够进入 scoring 回放的篮球信号。"""

    cache = load_detections(Path(cache_path))
    return any(
        frame.balls or frame.rims or frame.shoots or frame.mades
        for frame in cache.frames
    )
