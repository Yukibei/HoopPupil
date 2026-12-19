"""互动训练目标点生成器。"""

from __future__ import annotations

import time

from app.training.schemas import TargetPoint, TrainingMode

_DIFFICULTY = {
    1: {"radius": 0.12, "timeout": 7.0},
    2: {"radius": 0.105, "timeout": 5.8},
    3: {"radius": 0.09, "timeout": 4.8},
}

_MODE_COUNTS = {
    TrainingMode.DRIBBLE_TOUCH: {1: 2, 2: 2, 3: 3},
    TrainingMode.SHOOTING_FORM: {1: 1, 2: 1, 3: 1},
    TrainingMode.DEFENSE_SLIDE: {1: 1, 2: 1, 3: 2},
}

_DRIBBLE_SLOTS = [
    (0.28, 0.62, "左手区", "#3b82f6"),
    (0.5, 0.7, "中轴区", "#22c55e"),
    (0.72, 0.62, "右手区", "#f59e0b"),
    (0.38, 0.82, "变向区", "#ef4444"),
    (0.62, 0.82, "收球区", "#8b5cf6"),
]

_SHOOTING_SLOTS = [
    (0.5, 0.26, "出手点", "#f59e0b"),
    (0.54, 0.3, "稳定点", "#3b82f6"),
]

_DEFENSE_SLOTS = [
    (0.24, 0.62, "左滑步", "#3b82f6"),
    (0.5, 0.58, "中轴站位", "#22c55e"),
    (0.76, 0.62, "右滑步", "#ef4444"),
    (0.5, 0.76, "回收站位", "#f59e0b"),
]


class TargetGenerator:
    """按模式生成稳定、可预期的训练目标。"""

    def __init__(self) -> None:
        self._next_id = 0
        self._cursor = {mode: 0 for mode in TrainingMode}

    def _make_id(self) -> int:
        self._next_id += 1
        return self._next_id

    @staticmethod
    def _slots_for_mode(mode: TrainingMode) -> list[tuple[float, float, str, str]]:
        if mode == TrainingMode.DRIBBLE_TOUCH:
            return _DRIBBLE_SLOTS
        if mode == TrainingMode.SHOOTING_FORM:
            return _SHOOTING_SLOTS
        if mode == TrainingMode.DEFENSE_SLIDE:
            return _DEFENSE_SLOTS
        return []

    def _config(self, mode: TrainingMode, difficulty: int) -> tuple[float, float, int]:
        config = _DIFFICULTY.get(difficulty, _DIFFICULTY[1])
        count = _MODE_COUNTS.get(mode, {}).get(difficulty, 0)
        return config["radius"], config["timeout"], count

    def _build_target(
        self,
        mode: TrainingMode,
        slot: tuple[float, float, str, str],
        radius: float,
        timeout_sec: float,
        created_at: float,
    ) -> TargetPoint:
        x, y, label, color = slot
        return TargetPoint(
            id=self._make_id(),
            x=x,
            y=y,
            radius=radius,
            color=color,
            label=label,
            timeout_sec=timeout_sec,
            created_at=created_at,
        )

    def _take_slots(
        self,
        mode: TrainingMode,
        count: int,
    ) -> list[tuple[float, float, str, str]]:
        slots = self._slots_for_mode(mode)
        if not slots or count <= 0:
            return []

        start = self._cursor[mode]
        selected = [
            slots[(start + index) % len(slots)]
            for index in range(min(count, len(slots)))
        ]
        self._cursor[mode] = (start + len(selected)) % len(slots)
        return selected

    def generate(self, mode: TrainingMode, difficulty: int = 1) -> list[TargetPoint]:
        if mode == TrainingMode.FREE_PRACTICE:
            return []

        radius, timeout_sec, count = self._config(mode, difficulty)
        created_at = time.time()
        return [
            self._build_target(mode, slot, radius, timeout_sec, created_at)
            for slot in self._take_slots(mode, count)
        ]

    def generate_single(self, mode: TrainingMode, difficulty: int = 1) -> TargetPoint:
        radius, timeout_sec, _count = self._config(mode, difficulty)
        created_at = time.time()
        slots = self._take_slots(mode, 1)
        slot = slots[0] if slots else (0.5, 0.3, "准备", "#3b82f6")
        return self._build_target(mode, slot, radius, timeout_sec, created_at)
