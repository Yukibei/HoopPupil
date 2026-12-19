from __future__ import annotations

import time
from dataclasses import dataclass


@dataclass
class StageStats:
    count: int = 0
    total_sec: float = 0.0

    @property
    def avg_sec(self) -> float:
        return self.total_sec / self.count if self.count else 0.0


class ScoringProfiler:
    STAGES = (
        "primary_model",
        "assist_model",
        "person_detect",
        "reid_extract",
        "scoring_rules",
        "highlight_gen",
        "total",
    )

    def __init__(self) -> None:
        self._stats = {stage: StageStats() for stage in self.STAGES}
        self._started_at: dict[str, float] = {}

    def start(self, stage: str) -> None:
        self._ensure_stage(stage)
        self._started_at[stage] = time.perf_counter()

    def stop(self, stage: str) -> None:
        self._ensure_stage(stage)
        started_at = self._started_at.pop(stage, None)
        if started_at is None:
            raise ValueError(f"Stage not started: {stage}")
        elapsed = time.perf_counter() - started_at
        stats = self._stats[stage]
        stats.count += 1
        stats.total_sec += elapsed

    def report(self) -> str:
        header = f"{'stage':<14} {'count':>7} {'total_sec':>12} {'avg_sec':>12}"
        lines = [header, "-" * len(header)]
        for stage in self.STAGES:
            stats = self._stats[stage]
            lines.append(
                f"{stage:<14} {stats.count:>7} {stats.total_sec:>12.4f} {stats.avg_sec:>12.4f}"
            )
        return "\n".join(lines)

    def _ensure_stage(self, stage: str) -> None:
        if stage not in self._stats:
            raise ValueError(f"Unknown stage: {stage}")