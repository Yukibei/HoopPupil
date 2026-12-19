from __future__ import annotations

import re
from dataclasses import dataclass

from app.demo.scoring.scorer import ScoreEvent

_HARD_NEGATIVE_KEYWORDS = (
    "手机屏幕",
    "拍摄界面",
    "录制界面",
    "未见球员",
    "未见篮球",
    "纯背景",
    "暂停",
)
_NEGATIVE_KEYWORDS = (
    "观众席",
    "看台",
    "记分牌",
    "无关画面",
    "界面",
)
_NEGATED_POSITIVE_PHRASES = (
    "尚未出手",
    "未出手",
    "尚未投篮",
    "未投篮",
    "尚未接近篮筐",
    "未接近篮筐",
)
_WEAK_POSITIVE_KEYWORDS = (
    "运球",
    "推进",
    "准备进攻",
    "尚未出手",
    "持球",
    "观察",
)
_POSITIVE_KEYWORDS = {
    "投篮": 0.28,
    "出手": 0.28,
    "上篮": 0.34,
    "扣篮": 0.38,
    "进球": 0.36,
    "篮筐": 0.18,
    "终结": 0.18,
    "快攻": 0.16,
    "突破": 0.14,
}
_ACTION_WEIGHTS = {
    "dunk": 0.34,
    "three_pointer": 0.24,
    "two_pointer": 0.2,
    "free_throw": 0.18,
    "block": 0.12,
    "steal": 0.1,
}
_MIN_ACCEPT_SCORE = 0.42
_MOTION_SCORE_PATTERN = re.compile(r"score=(?P<score>\d+(?:\.\d+)?)")
_VERTICAL_CHANGE_PATTERN = re.compile(r"vert=(?P<vert>-?\d+(?:\.\d+)?)")


@dataclass(frozen=True)
class FallbackCandidate:
    event: ScoreEvent
    quality_score: float
    rejected: bool
    reason: str


def select_motion_fallback_events(
    events: list[ScoreEvent],
    clip_count: int | None,
) -> list[ScoreEvent]:
    candidates = [
        assess_motion_fallback_event(event)
        for event in events
        if "motion_fallback" in (event.trigger or "")
    ]
    if not candidates:
        return []

    usable = [candidate for candidate in candidates if not candidate.rejected]
    preferred = [candidate for candidate in usable if candidate.quality_score >= _MIN_ACCEPT_SCORE]
    ranked = preferred or usable
    if not ranked:
        return []

    ranked.sort(key=lambda candidate: (candidate.quality_score, candidate.event.confidence, -candidate.event.time_sec), reverse=True)
    limit = clip_count if clip_count and clip_count > 0 else len(ranked)
    if not preferred:
        ranked = ranked[:1]
        limit = min(limit, len(ranked))

    return sorted(
        [candidate.event for candidate in ranked[:limit]],
        key=lambda event: event.time_sec,
    )


def assess_motion_fallback_event(event: ScoreEvent) -> FallbackCandidate:
    trigger = event.trigger or ""
    lower_trigger = trigger.lower()
    reason_parts: list[str] = []
    positive_hits = 0
    has_negated_positive = any(phrase in trigger for phrase in _NEGATED_POSITIVE_PHRASES)

    if any(keyword in trigger for keyword in _HARD_NEGATIVE_KEYWORDS):
        return FallbackCandidate(
            event=event,
            quality_score=0.0,
            rejected=True,
            reason="hard_negative",
        )

    score = min(0.35, max(0.0, event.confidence) * 0.5)
    if "vlm_confirmed" in lower_trigger:
        score += 0.26
        reason_parts.append("vlm_confirmed")
    if "vlm_demoted" in lower_trigger:
        score -= 0.18
        reason_parts.append("vlm_demoted")

    motion_score = _extract_metric(_MOTION_SCORE_PATTERN, trigger)
    if motion_score is not None:
        score += min(0.22, motion_score / 50.0)
        reason_parts.append("motion")

    vertical_change = abs(_extract_metric(_VERTICAL_CHANGE_PATTERN, trigger) or 0.0)
    if vertical_change > 0:
        score += min(0.18, vertical_change * 0.12)
        reason_parts.append("vertical")

    for keyword, bonus in _POSITIVE_KEYWORDS.items():
        if keyword in trigger:
            if has_negated_positive and keyword in {"投篮", "出手", "篮筐"}:
                reason_parts.append(f"negated:{keyword}")
                continue
            score += bonus
            positive_hits += 1
            reason_parts.append(keyword)

    for keyword in _WEAK_POSITIVE_KEYWORDS:
        if keyword in trigger:
            score -= 0.08
            reason_parts.append(f"weak:{keyword}")

    for keyword in _NEGATIVE_KEYWORDS:
        if keyword in trigger:
            score -= 0.22
            reason_parts.append(f"negative:{keyword}")

    action_info = getattr(event, "_action_info", None) or {}
    action_type = action_info.get("action_type")
    action_confidence = float(action_info.get("action_confidence") or 0.0)
    if action_type in _ACTION_WEIGHTS and action_confidence > 0:
        score += _ACTION_WEIGHTS[action_type] * min(1.0, action_confidence)
        positive_hits += 1
        reason_parts.append(f"action:{action_type}")

    if "vlm_demoted" in lower_trigger and (positive_hits == 0 or has_negated_positive):
        score = min(score, 0.24)
        reason_parts.append("demoted_non_scoring_cap")

    final_score = round(max(0.0, score), 3)
    return FallbackCandidate(
        event=event,
        quality_score=final_score,
        rejected=False,
        reason="|".join(reason_parts) or "base",
    )


def _extract_metric(pattern: re.Pattern[str], trigger: str) -> float | None:
    match = pattern.search(trigger)
    if not match:
        return None
    try:
        return float(next(iter(match.groupdict().values())))
    except (TypeError, ValueError, StopIteration):
        return None
