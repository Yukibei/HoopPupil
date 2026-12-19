from __future__ import annotations

from dataclasses import dataclass

from app.pose.video.joint_types import DetectorCue


@dataclass(frozen=True)
class DetectorSignalMetrics:
    ball_visible_ratio: float
    rim_visible_ratio: float
    control_ratio: float
    release_ratio: float
    rim_ratio: float
    finish_ratio: float
    dunk_ratio: float
    pass_ratio: float
    late_control_ratio: float
    late_release_ratio: float
    late_finish_ratio: float
    toward_rim_ratio: float
    away_from_rim_ratio: float
    rim_reliability: float


def has_effective_detector_signal(cues: list[DetectorCue]) -> bool:
    return any(
        cue.ball_visible
        or cue.rim_visible
        or cue.release_score > 0.01
        or cue.rim_score > 0.01
        or cue.control_score > 0.01
        or cue.dunk_score > 0.01
        or cue.pass_score > 0.01
        for cue in cues
    )


def summarize_detector_signals(cues: list[DetectorCue]) -> DetectorSignalMetrics:
    rim_visible_ratio = ratio(cues, lambda cue: cue.rim_visible)
    rim_ratio = ratio(cues, lambda cue: cue.rim_score >= 0.45)
    return DetectorSignalMetrics(
        ball_visible_ratio=ratio(cues, lambda cue: cue.ball_visible),
        rim_visible_ratio=rim_visible_ratio,
        control_ratio=ratio(cues, lambda cue: cue.control_score >= 0.55),
        release_ratio=ratio(cues, lambda cue: cue.release_score >= 0.55),
        rim_ratio=rim_ratio,
        finish_ratio=ratio(cues, lambda cue: cue.rim_score >= 0.7 and cue.release_score >= 0.4),
        dunk_ratio=ratio(cues, lambda cue: cue.dunk_score >= 0.55),
        pass_ratio=ratio(cues, lambda cue: cue.pass_score >= 0.55),
        late_control_ratio=tail_ratio(cues, lambda cue: cue.control_score >= 0.55),
        late_release_ratio=tail_ratio(cues, lambda cue: cue.release_score >= 0.55),
        late_finish_ratio=tail_ratio(cues, lambda cue: cue.rim_score >= 0.7 and cue.release_score >= 0.4),
        toward_rim_ratio=trajectory_toward_rim_ratio(cues),
        away_from_rim_ratio=trajectory_away_from_rim_ratio(cues),
        rim_reliability=min(1.0, rim_visible_ratio / 0.25) if rim_visible_ratio > 0 else 0.0,
    )


def ratio(cues: list[DetectorCue], predicate) -> float:
    if not cues:
        return 0.0
    return sum(1 for cue in cues if predicate(cue)) / len(cues)


def tail_ratio(cues: list[DetectorCue], predicate, tail_window_ratio: float = 0.5) -> float:
    if not cues:
        return 0.0
    tail_size = max(3, int(len(cues) * tail_window_ratio))
    return ratio(cues[-tail_size:], predicate)


def trajectory_toward_rim_ratio(cues: list[DetectorCue]) -> float:
    deltas = trajectory_rim_deltas(cues)
    if not deltas:
        return 0.0
    return sum(1 for delta in deltas if delta >= 0.04) / len(deltas)


def trajectory_away_from_rim_ratio(cues: list[DetectorCue]) -> float:
    deltas = trajectory_rim_deltas(cues)
    if not deltas:
        return 0.0
    return sum(1 for delta in deltas if delta <= -0.04) / len(deltas)


def trajectory_rim_deltas(cues: list[DetectorCue]) -> list[float]:
    deltas: list[float] = []
    for prev, curr in zip(cues, cues[1:]):
        if not (prev.ball_visible and curr.ball_visible and prev.rim_visible and curr.rim_visible):
            continue
        if max(prev.release_score, curr.release_score) < 0.45 and max(prev.rim_score, curr.rim_score) < 0.20:
            continue
        deltas.append(curr.rim_score - prev.rim_score)
    return deltas
