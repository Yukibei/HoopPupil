"""P3: ReID 身份关联 — PersonRegistry。

核心逻辑:
- 新 track 出现 → 提取 ReID 特征 → 与历史库匹配
- 匹配分 > 阈值 → 绑定已有 person_id (身份恢复)
- 匹配分 < 阈值 → 创建新 person_id
- 记录每次"身份恢复"事件供 P4 展示
"""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
from PIL import Image


@dataclass
class ReIDEvent:
    """一次 ReID 身份关联事件。"""
    frame_idx: int
    track_id: int
    person_id: int
    event_type: str  # "new" | "matched" | "recovered"
    confidence: float = 0.0


class PersonRegistry:
    """维护 person_id → 特征向量 的映射，处理 track→person 关联。"""

    def __init__(self, match_threshold: float = 0.6,
                 feature_momentum: float = 0.8):
        self.persons: dict[int, np.ndarray] = {}
        self.track_to_person: dict[int, int] = {}
        self._next_pid = 1
        self.threshold = match_threshold
        self.momentum = feature_momentum
        self.events: list[ReIDEvent] = []

    def update(self, track_id: int, feature: np.ndarray,
               frame_idx: int) -> tuple[int, str]:
        """关联 track 到 person，返回 (person_id, event_type)。"""
        feature = feature / (np.linalg.norm(feature) + 1e-8)

        # 已知 track → 直接返回
        if track_id in self.track_to_person:
            pid = self.track_to_person[track_id]
            self._update_feature(pid, feature)
            return pid, "known"

        # 新 track → 与所有已知 person 比较
        best_pid, best_score = self._find_best_match(feature)

        if best_score >= self.threshold and best_pid is not None:
            self.track_to_person[track_id] = best_pid
            self._update_feature(best_pid, feature)
            event_type = "recovered"
            self.events.append(ReIDEvent(
                frame_idx=frame_idx,
                track_id=track_id,
                person_id=best_pid,
                event_type=event_type,
                confidence=best_score,
            ))
            return best_pid, event_type

        # 无匹配 → 新 person
        pid = self._next_pid
        self._next_pid += 1
        self.persons[pid] = feature.copy()
        self.track_to_person[track_id] = pid
        event_type = "new"
        self.events.append(ReIDEvent(
            frame_idx=frame_idx,
            track_id=track_id,
            person_id=pid,
            event_type=event_type,
        ))
        return pid, event_type

    def get_person_id(self, track_id: int) -> int | None:
        return self.track_to_person.get(track_id)

    def get_recovery_events(self) -> list[ReIDEvent]:
        return [e for e in self.events if e.event_type == "recovered"]

    def _find_best_match(self, feature: np.ndarray
                         ) -> tuple[int | None, float]:
        if not self.persons:
            return None, 0.0
        best_pid = None
        best_score = -1.0
        for pid, ref_feat in self.persons.items():
            score = float(np.dot(feature, ref_feat))
            if score > best_score:
                best_score = score
                best_pid = pid
        return best_pid, best_score

    def _update_feature(self, pid: int, feature: np.ndarray):
        old = self.persons[pid]
        self.persons[pid] = (self.momentum * old
                             + (1 - self.momentum) * feature)
        norm = np.linalg.norm(self.persons[pid])
        if norm > 0:
            self.persons[pid] /= norm
