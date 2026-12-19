from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol

from app.pose.classifier import ACTION_LABELS, ACTION_STEPS
from app.pose.schemas import ActionResult, Keypoint
from app.pose.video.joint_types import PoseSampleFrame


class _ScoreActionClassifier(Protocol):
    def score_actions(self, keypoints: list[Keypoint]) -> dict[str, float]:
        ...


@dataclass(frozen=True)
class TemporalPoseDecision:
    action_type: str
    action_label: str
    action_score: float
    vote_map: dict[str, float]


@dataclass(frozen=True)
class _SequenceFeatures:
    one_arm_up_ratio: float
    both_arms_up_ratio: float
    above_head_ratio: float
    hands_near_chest_ratio: float
    hands_compact_ratio: float
    wrists_level_ratio: float
    knee_drive_ratio: float
    lead_knee_up_ratio: float
    body_tilt_ratio: float
    no_hands_up_ratio: float
    wrist_below_hip_ratio: float
    hands_spread_ratio: float
    layup_event_ratio: float
    pass_event_ratio: float
    shot_event_ratio: float
    layup_sequence_ratio: float


def decide_temporal_pose_action(
    action_classifier: _ScoreActionClassifier,
    pose_samples: list[PoseSampleFrame],
) -> TemporalPoseDecision:
    if not pose_samples:
        return TemporalPoseDecision("unknown", "未知", 0.0, {})

    vote_series = {action: [] for action in ACTION_LABELS}
    for sample in pose_samples:
        score_map = action_classifier.score_actions(sample.keypoints)
        for action in vote_series:
            vote_series[action].append(_clamp01(score_map.get(action, 0.0)))

    features = _collect_sequence_features(pose_samples)
    vote_map = {action: _merge_action_signal(action, vote_series[action], features) for action in vote_series}
    vote_map = _apply_sequence_overrides(vote_map, features)

    best_action = max(vote_map, key=vote_map.get, default="unknown")
    best_score = vote_map.get(best_action, 0.0)
    return TemporalPoseDecision(best_action, ACTION_LABELS.get(best_action, "未知"), round(best_score * 100, 1), vote_map)


def merge_pose_vote_maps(
    temporal_vote_map: dict[str, float],
    keyframe_vote_map: dict[str, float],
    temporal_weight: float = 0.86,
) -> dict[str, float]:
    if not temporal_vote_map and not keyframe_vote_map:
        return {}

    keyframe_weight = 1.0 - temporal_weight
    merged: dict[str, float] = {}
    for action in set(temporal_vote_map) | set(keyframe_vote_map):
        temporal_score = temporal_vote_map.get(action, 0.0)
        keyframe_score = keyframe_vote_map.get(action, 0.0)
        merged[action] = _clamp01(temporal_score * temporal_weight + keyframe_score * keyframe_weight)
    return merged


def build_action_result_from_votes(vote_map: dict[str, float], fallback: TemporalPoseDecision) -> ActionResult:
    if not vote_map:
        return ActionResult(fallback.action_type, fallback.action_label, fallback.action_score, ACTION_STEPS.get(fallback.action_type, []))

    action_type = max(vote_map, key=vote_map.get)
    return ActionResult(action_type, ACTION_LABELS.get(action_type, fallback.action_label), round(vote_map[action_type] * 100, 1), ACTION_STEPS.get(action_type, []))


def _merge_action_signal(action_type: str, series: list[float], features: _SequenceFeatures) -> float:
    mean_score = _average(series)
    peak_count = max(2, min(10, max(1, len(series) // 12)))
    peak_score = _top_average(series, peak_count)
    tail_window = series[-max(4, min(18, len(series) // 3 or 1)):] if series else []
    tail_peak = _top_average(tail_window, min(4, len(tail_window) or 1))
    temporal_hint = _temporal_hint(action_type, features)
    return _clamp01(mean_score * 0.16 + peak_score * 0.42 + tail_peak * 0.18 + temporal_hint * 0.24)


def _temporal_hint(action_type: str, features: _SequenceFeatures) -> float:
    if action_type == "layup":
        return _clamp01(
            features.layup_event_ratio * 0.26
            + features.layup_sequence_ratio * 0.30
            + features.one_arm_up_ratio * 0.14
            + features.lead_knee_up_ratio * 0.16
            + features.knee_drive_ratio * 0.12
            + features.body_tilt_ratio * 0.08
            + features.above_head_ratio * 0.08
            - features.pass_event_ratio * 0.20
        )
    if action_type == "pass":
        return _clamp01(
            features.pass_event_ratio * 0.18
            + features.hands_near_chest_ratio * 0.10
            + features.hands_compact_ratio * 0.08
            + features.no_hands_up_ratio * 0.04
            - features.layup_event_ratio * 0.30
            - features.layup_sequence_ratio * 0.36
            - features.lead_knee_up_ratio * 0.18
            - features.knee_drive_ratio * 0.14
            - features.above_head_ratio * 0.12
            - features.body_tilt_ratio * 0.08
        )
    if action_type == "shoot":
        return _clamp01(
            features.shot_event_ratio * 0.42
            + features.both_arms_up_ratio * 0.18
            + features.above_head_ratio * 0.16
            + features.wrists_level_ratio * 0.10
            - features.knee_drive_ratio * 0.08
        )
    if action_type == "dribble":
        return _clamp01(features.wrist_below_hip_ratio * 0.38 + features.no_hands_up_ratio * 0.12)
    if action_type == "defend":
        return _clamp01(features.hands_spread_ratio * 0.34 + features.no_hands_up_ratio * 0.10)
    if action_type == "dunk":
        return _clamp01(features.above_head_ratio * 0.30 + features.both_arms_up_ratio * 0.22 + features.lead_knee_up_ratio * 0.08)
    return 0.0


def _apply_sequence_overrides(vote_map: dict[str, float], features: _SequenceFeatures) -> dict[str, float]:
    adjusted = {key: _clamp01(value) for key, value in vote_map.items()}

    strong_layup = features.layup_sequence_ratio >= 0.55 or (
        features.layup_event_ratio >= 0.18 and features.lead_knee_up_ratio >= 0.14 and features.one_arm_up_ratio >= 0.12
    )
    if strong_layup:
        adjusted["layup"] = _clamp01(adjusted.get("layup", 0.0) + 0.16)
        adjusted["shoot"] = _clamp01(adjusted.get("shoot", 0.0) + 0.04)
        adjusted["pass"] = _clamp01(adjusted.get("pass", 0.0) - 0.14)

    release_finish_like = features.above_head_ratio >= 0.08 and features.pass_event_ratio < 0.16
    if release_finish_like and features.layup_event_ratio >= 0.14:
        adjusted["layup"] = _clamp01(adjusted.get("layup", 0.0) + 0.08)
        adjusted["pass"] = _clamp01(adjusted.get("pass", 0.0) - 0.08)

    strong_pass = features.pass_event_ratio >= 0.24 and features.layup_event_ratio < 0.12 and features.lead_knee_up_ratio < 0.12
    if strong_pass:
        adjusted["pass"] = _clamp01(adjusted.get("pass", 0.0) + 0.05)

    return adjusted


def _collect_sequence_features(pose_samples: list[PoseSampleFrame]) -> _SequenceFeatures:
    counters = {name: 0 for name in (
        "one_arm_up", "both_arms_up", "above_head", "hands_near_chest", "hands_compact", "wrists_level",
        "knee_drive", "lead_knee_up", "body_tilt", "no_hands_up", "wrist_below_hip", "hands_spread",
        "layup_event", "pass_event", "shot_event",
    )}
    gather_flags: list[bool] = []
    drive_flags: list[bool] = []
    finish_flags: list[bool] = []
    total = 0

    for sample in pose_samples:
        kp = {point.name: point for point in sample.keypoints}
        required = ("nose", "left_shoulder", "right_shoulder", "left_wrist", "right_wrist", "left_hip", "right_hip", "left_knee", "right_knee")
        if any(name not in kp for name in required):
            continue

        total += 1
        shoulder_mid_x = _average([kp["left_shoulder"].x, kp["right_shoulder"].x])
        shoulder_mid_y = _average([kp["left_shoulder"].y, kp["right_shoulder"].y])
        hip_mid_x = _average([kp["left_hip"].x, kp["right_hip"].x])
        hip_mid_y = _average([kp["left_hip"].y, kp["right_hip"].y])
        chest_y = _average([shoulder_mid_y, hip_mid_y])
        chest_band = max(0.055, abs(hip_mid_y - shoulder_mid_y) * 0.32)

        right_wrist = kp["right_wrist"]
        left_wrist = kp["left_wrist"]
        right_knee = kp["right_knee"]
        left_knee = kp["left_knee"]
        right_up = right_wrist.y < kp["right_shoulder"].y - 0.015
        left_up = left_wrist.y < kp["left_shoulder"].y - 0.015
        one_arm_up = right_up != left_up
        both_arms_up = right_up and left_up
        above_head = min(right_wrist.y, left_wrist.y) < kp["nose"].y + 0.02
        hands_near_chest = abs(right_wrist.y - chest_y) < chest_band and abs(left_wrist.y - chest_y) < chest_band
        hands_compact = abs(right_wrist.x - left_wrist.x) < 0.18
        wrists_level = abs(right_wrist.y - left_wrist.y) < 0.08
        knee_drive = abs(left_knee.y - right_knee.y) > 0.10
        lead_knee_up = min(left_knee.y, right_knee.y) < hip_mid_y + 0.05
        body_tilt = abs(shoulder_mid_x - hip_mid_x) > 0.03
        no_hands_up = not right_up and not left_up
        wrist_below_hip = right_wrist.y > hip_mid_y or left_wrist.y > hip_mid_y
        hands_spread = abs(right_wrist.x - left_wrist.x) > 0.30
        layup_event = one_arm_up and (knee_drive or lead_knee_up)
        pass_event = hands_near_chest and hands_compact and no_hands_up
        shot_event = both_arms_up and above_head

        gather_flags.append(hands_near_chest and hands_compact)
        drive_flags.append(layup_event)
        finish_flags.append(above_head or (one_arm_up and body_tilt))
        counters["one_arm_up"] += int(one_arm_up)
        counters["both_arms_up"] += int(both_arms_up)
        counters["above_head"] += int(above_head)
        counters["hands_near_chest"] += int(hands_near_chest)
        counters["hands_compact"] += int(hands_compact)
        counters["wrists_level"] += int(wrists_level)
        counters["knee_drive"] += int(knee_drive)
        counters["lead_knee_up"] += int(lead_knee_up)
        counters["body_tilt"] += int(body_tilt)
        counters["no_hands_up"] += int(no_hands_up)
        counters["wrist_below_hip"] += int(wrist_below_hip)
        counters["hands_spread"] += int(hands_spread)
        counters["layup_event"] += int(layup_event)
        counters["pass_event"] += int(pass_event)
        counters["shot_event"] += int(shot_event)

    if total <= 0:
        return _SequenceFeatures(*(0.0 for _ in range(16)))

    layup_sequence_ratio = 0.0
    if _has_ordered_pair(drive_flags, finish_flags):
        layup_sequence_ratio += 0.6
    if _has_ordered_triplet(gather_flags, drive_flags, finish_flags):
        layup_sequence_ratio += 0.4

    return _SequenceFeatures(
        counters["one_arm_up"] / total,
        counters["both_arms_up"] / total,
        counters["above_head"] / total,
        counters["hands_near_chest"] / total,
        counters["hands_compact"] / total,
        counters["wrists_level"] / total,
        counters["knee_drive"] / total,
        counters["lead_knee_up"] / total,
        counters["body_tilt"] / total,
        counters["no_hands_up"] / total,
        counters["wrist_below_hip"] / total,
        counters["hands_spread"] / total,
        counters["layup_event"] / total,
        counters["pass_event"] / total,
        counters["shot_event"] / total,
        min(1.0, layup_sequence_ratio),
    )


def _has_ordered_pair(first_flags: list[bool], second_flags: list[bool]) -> bool:
    first_index = next((index for index, flag in enumerate(first_flags) if flag), -1)
    return first_index >= 0 and any(second_flags[index] for index in range(first_index + 1, len(second_flags)))


def _has_ordered_triplet(first_flags: list[bool], second_flags: list[bool], third_flags: list[bool]) -> bool:
    first_index = next((index for index, flag in enumerate(first_flags) if flag), -1)
    if first_index < 0:
        return False
    second_index = next((index for index in range(first_index + 1, len(second_flags)) if second_flags[index]), -1)
    return second_index >= 0 and any(third_flags[index] for index in range(second_index + 1, len(third_flags)))


def _top_average(values: list[float], count: int) -> float:
    return _average(sorted(values, reverse=True)[:max(1, count)]) if values else 0.0


def _average(values: list[float]) -> float:
    return sum(values) / len(values) if values else 0.0


def _clamp01(value: float) -> float:
    return max(0.0, min(1.0, value))
