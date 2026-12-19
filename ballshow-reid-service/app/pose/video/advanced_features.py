from __future__ import annotations

import math

from app.pose.video.joint_types import (
    AdvancedFeatures,
    DetectorCue,
    LandingDirectionFeature,
    RimDistanceSample,
    RimDistanceSeriesFeature,
    TrajectoryCurvatureFeature,
)

_MIN_CURVATURE_POINTS = 4
_MIN_RIM_POINTS = 3


def analyze_advanced_features(detector_cues: list[DetectorCue]) -> AdvancedFeatures:
    return AdvancedFeatures(
        trajectory_curvature=_build_trajectory_curvature(detector_cues),
        rim_distance_series=_build_rim_distance_series(detector_cues),
        landing_direction=_build_landing_direction(detector_cues),
    )


def _build_trajectory_curvature(detector_cues: list[DetectorCue]) -> TrajectoryCurvatureFeature:
    visible = _ball_visible_cues(detector_cues)
    if len(visible) < _MIN_CURVATURE_POINTS:
        return _unavailable_trajectory("轨迹点不足，暂时无法建立稳定弧线特征")

    start = visible[0]
    end = visible[-1]
    turn_scores = [_turn_score(prev, curr, nxt) for prev, curr, nxt in zip(visible, visible[1:], visible[2:])]
    arc_scores = [_arc_score(start, cue, end) for cue in visible[1:-1]]
    score = _clamp01(_avg(turn_scores) * 0.58 + max(arc_scores or [0.0]) * 0.42)
    confidence = _clamp01(0.32 + min(len(visible), 8) / 14 + _avg([cue.release_score for cue in visible]) * 0.25)
    level = "high" if score >= 0.62 else "medium" if score >= 0.28 else "low"
    peak_frame_index = min(visible, key=lambda cue: cue.ball_y if cue.ball_y is not None else 1.0).frame_index
    summary = (
        "轨迹弧线明显，更像完整终结上扬。"
        if level == "high"
        else "轨迹存在一定弧线，可作为终结参考。"
        if level == "medium"
        else "轨迹弧线偏弱，更像平直外送或控制不足。"
    )
    return TrajectoryCurvatureFeature(
        available=True,
        confidence=round(confidence, 4),
        score=round(score, 4),
        level=level,
        samples=len(visible),
        peak_frame_index=peak_frame_index,
        summary=summary,
    )


def _build_rim_distance_series(detector_cues: list[DetectorCue]) -> RimDistanceSeriesFeature:
    paired = _paired_visible_cues(detector_cues)
    if len(paired) < _MIN_RIM_POINTS:
        return _unavailable_rim_series("同帧球筐可见点不足，无法建立向筐距离序列")

    samples = [
        RimDistanceSample(
            frame_index=cue.frame_index,
            timestamp_sec=round(cue.timestamp_sec, 3),
            distance=round(_normalized_rim_distance(cue), 4),
            visible=True,
        )
        for cue in paired
    ]
    deltas = [prev.distance - curr.distance for prev, curr in zip(samples, samples[1:])]
    approach_ratio = _clamp01(sum(1 for delta in deltas if delta >= 0.02) / max(len(deltas), 1))
    min_distance = min(sample.distance for sample in samples)
    distance_span = max(sample.distance for sample in samples) - min_distance

    if approach_ratio >= 0.62:
        trend = "approaching"
        summary = "球路在向筐接近并逐步收束。"
    elif approach_ratio <= 0.25 and samples[-1].distance > samples[0].distance + 0.04:
        trend = "leaving"
        summary = "球路后段明显远离篮筐。"
    elif distance_span <= 0.12:
        trend = "stable"
        summary = "球路与篮筐关系整体稳定，但收束信号有限。"
    else:
        trend = "mixed"
        summary = "球路与篮筐关系波动较大，仅能提供混合参考。"

    confidence = _clamp01(0.30 + min(len(samples), 8) / 14 + max(0.0, samples[0].distance - min_distance) * 0.38)
    if trend in {"mixed", "stable"}:
        confidence = min(confidence, 0.68)

    return RimDistanceSeriesFeature(
        available=True,
        confidence=round(confidence, 4),
        trend=trend,
        min_distance=round(min_distance, 4),
        approach_ratio=round(approach_ratio, 4),
        samples=samples,
        summary=summary,
    )


def _build_landing_direction(detector_cues: list[DetectorCue]) -> LandingDirectionFeature:
    paired = _paired_visible_cues(detector_cues)
    if len(paired) < _MIN_RIM_POINTS:
        return _unavailable_landing("终结阶段缺少稳定球筐同帧点，落点方向不可可靠判断")

    best_index = min(range(len(paired)), key=lambda index: _normalized_rim_distance(paired[index]))
    focus_cues = paired[best_index : min(len(paired), best_index + 2)] or [paired[best_index]]
    min_distance = _normalized_rim_distance(paired[best_index])
    if min_distance > 0.72:
        return _unavailable_landing("球体未稳定进入近筐窗口，落点方向不可可靠判断")

    horizontal_offset = _avg([_normalized_horizontal_offset(cue) for cue in focus_cues])
    vertical_offset = _avg([_normalized_vertical_offset(cue) for cue in focus_cues])
    direction = _resolve_direction(horizontal_offset, vertical_offset)
    confidence = _clamp01(0.24 + min(len(paired), 8) / 16 + max(0.0, 0.55 - min_distance) * 0.85)
    if direction == "center":
        confidence = min(0.92, max(0.35, confidence * 0.92))
    zone = _resolve_zone(horizontal_offset, vertical_offset)
    summary = _landing_summary(direction, confidence)

    return LandingDirectionFeature(
        available=True,
        confidence=round(confidence, 4),
        direction=direction,
        horizontal_offset=round(horizontal_offset, 4),
        vertical_offset=round(vertical_offset, 4),
        zone=zone,
        summary=summary,
    )


def _ball_visible_cues(detector_cues: list[DetectorCue]) -> list[DetectorCue]:
    return [
        cue
        for cue in detector_cues
        if cue.ball_visible and cue.ball_x is not None and cue.ball_y is not None
    ]


def _paired_visible_cues(detector_cues: list[DetectorCue]) -> list[DetectorCue]:
    return [
        cue
        for cue in detector_cues
        if cue.ball_visible
        and cue.rim_visible
        and cue.ball_x is not None
        and cue.ball_y is not None
        and cue.rim_x is not None
        and cue.rim_y is not None
        and cue.rim_width is not None
        and cue.rim_height is not None
    ]


def _normalized_rim_distance(cue: DetectorCue) -> float:
    scale = max((cue.rim_width or 0.0) * 4.0, (cue.rim_height or 0.0) * 4.0, 0.15)
    distance = math.hypot((cue.ball_x or 0.0) - (cue.rim_x or 0.0), (cue.ball_y or 0.0) - (cue.rim_y or 0.0))
    return _clamp01(distance / scale)


def _normalized_horizontal_offset(cue: DetectorCue) -> float:
    return ((cue.ball_x or 0.0) - (cue.rim_x or 0.0)) / max(cue.rim_width or 0.05, 0.05)


def _normalized_vertical_offset(cue: DetectorCue) -> float:
    return ((cue.ball_y or 0.0) - (cue.rim_y or 0.0)) / max(cue.rim_height or 0.05, 0.05)


def _turn_score(prev: DetectorCue, curr: DetectorCue, nxt: DetectorCue) -> float:
    vector_a = ((curr.ball_x or 0.0) - (prev.ball_x or 0.0), (curr.ball_y or 0.0) - (prev.ball_y or 0.0))
    vector_b = ((nxt.ball_x or 0.0) - (curr.ball_x or 0.0), (nxt.ball_y or 0.0) - (curr.ball_y or 0.0))
    norm_a = math.hypot(*vector_a)
    norm_b = math.hypot(*vector_b)
    if norm_a <= 1e-6 or norm_b <= 1e-6:
        return 0.0
    dot_value = (vector_a[0] * vector_b[0] + vector_a[1] * vector_b[1]) / (norm_a * norm_b)
    angle = math.acos(max(-1.0, min(1.0, dot_value)))
    return _clamp01(angle / math.pi)


def _arc_score(start: DetectorCue, mid: DetectorCue, end: DetectorCue) -> float:
    total_dx = (end.ball_x or 0.0) - (start.ball_x or 0.0)
    if abs(total_dx) <= 1e-6:
        return 0.0
    ratio = ((mid.ball_x or 0.0) - (start.ball_x or 0.0)) / total_dx
    baseline_y = (start.ball_y or 0.0) + ratio * ((end.ball_y or 0.0) - (start.ball_y or 0.0))
    return _clamp01(abs(baseline_y - (mid.ball_y or 0.0)) / 0.22)


def _resolve_direction(horizontal_offset: float, vertical_offset: float) -> str:
    horizontal = "left" if horizontal_offset <= -0.55 else "right" if horizontal_offset >= 0.55 else ""
    vertical = "short" if vertical_offset >= 0.55 else "long" if vertical_offset <= -0.55 else ""
    if not horizontal and not vertical:
        return "center"
    if horizontal and not vertical:
        return horizontal
    if vertical and not horizontal:
        return vertical
    return f"{horizontal}_{vertical}"


def _resolve_zone(horizontal_offset: float, vertical_offset: float) -> str:
    horizontal = "left_lane" if horizontal_offset <= -0.55 else "right_lane" if horizontal_offset >= 0.55 else "center_lane"
    vertical = "short_window" if vertical_offset >= 0.55 else "long_window" if vertical_offset <= -0.55 else "center_window"
    return f"{horizontal}:{vertical}"


def _landing_summary(direction: str, confidence: float) -> str:
    if direction == "center":
        return "落点接近居中，可作为终结控制参考。" if confidence >= 0.45 else "落点接近居中，但当前仅作低置信参考。"
    return f"落点呈现{direction}偏移，可作为终结偏移参考。"


def _unavailable_trajectory(reason: str) -> TrajectoryCurvatureFeature:
    return TrajectoryCurvatureFeature(False, 0.0, 0.0, "unknown", 0, -1, "轨迹弧线暂不可用。", reason)


def _unavailable_rim_series(reason: str) -> RimDistanceSeriesFeature:
    return RimDistanceSeriesFeature(False, 0.0, "unknown", 0.0, 0.0, [], "向筐距离序列暂不可用。", reason)


def _unavailable_landing(reason: str) -> LandingDirectionFeature:
    return LandingDirectionFeature(False, 0.0, "unknown", 0.0, 0.0, "center", "落点方向暂不可用。", reason)


def _avg(values: list[float]) -> float:
    return sum(values) / len(values) if values else 0.0


def _clamp01(value: float) -> float:
    return max(0.0, min(1.0, value))
