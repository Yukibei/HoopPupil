from __future__ import annotations

from dataclasses import dataclass

from app.pose.classifier import ACTION_LABELS
from app.pose.schemas import Keypoint
from app.pose.video.joint_types import JointActionCandidate, PoseSampleFrame
from app.pose.video.temporal_pose import _collect_sequence_features


@dataclass(frozen=True)
class _TailFinishSnapshot:
    finish_peak: float
    layup_peak: float
    shoot_peak: float


def build_pose_only_candidates(
    pose_samples: list[PoseSampleFrame],
    pose_action: str,
    pose_score: float,
    pose_vote_map: dict[str, float],
) -> list[JointActionCandidate]:
    pose_prior = {action: _clamp01(score) for action, score in pose_vote_map.items()}
    pose_prior[pose_action] = max(pose_prior.get(pose_action, 0.0), _clamp01(pose_score / 100.0))

    full_features = _collect_sequence_features(pose_samples)
    tail_samples = pose_samples[-_tail_window_size(len(pose_samples)):] if pose_samples else []
    tail_features = _collect_sequence_features(tail_samples)
    tail_finish = _summarize_tail_finish(tail_samples)

    finish_priority = _clamp01(
        tail_finish.finish_peak * 0.58
        + tail_features.above_head_ratio * 0.18
        + max(tail_features.one_arm_up_ratio, tail_features.both_arms_up_ratio) * 0.16
        + full_features.layup_sequence_ratio * 0.12
    )
    layup_boost = _clamp01(
        tail_finish.layup_peak * 0.48
        + tail_features.layup_event_ratio * 0.16
        + tail_features.layup_sequence_ratio * 0.24
        + full_features.layup_sequence_ratio * 0.18
    )
    shoot_boost = _clamp01(
        tail_finish.shoot_peak * 0.52
        + tail_features.shot_event_ratio * 0.18
        + full_features.shot_event_ratio * 0.16
    )

    if finish_priority < 0.35 and max(layup_boost, shoot_boost) < 0.30:
        return _rank_pose_prior(pose_prior)

    score_map = dict(pose_prior)
    score_map["layup"] = _clamp01(score_map.get("layup", 0.0) + layup_boost * 0.18 + finish_priority * 0.10)
    score_map["shoot"] = _clamp01(score_map.get("shoot", 0.0) + shoot_boost * 0.16 + finish_priority * 0.08)
    score_map["dribble"] = _clamp01(
        score_map.get("dribble", 0.0)
        - finish_priority * 0.22
        - layup_boost * 0.18
        - shoot_boost * 0.12
    )
    score_map["pass"] = _clamp01(score_map.get("pass", 0.0) - finish_priority * 0.10)

    finish_action = _pick_finish_action(score_map, layup_boost, shoot_boost)
    if finish_priority >= 0.40:
        score_map[finish_action] = _clamp01(max(score_map.get(finish_action, 0.0), pose_prior.get(finish_action, 0.0) + 0.14))
        score_map["dribble"] = _clamp01(score_map.get("dribble", 0.0) - 0.12)
        _apply_decisive_finish_override(score_map, finish_action, tail_features, layup_boost, shoot_boost)

    ranked = sorted(score_map.items(), key=lambda item: item[1], reverse=True)
    finish_reasons = _build_finish_reasons(finish_priority, finish_action, layup_boost, shoot_boost)
    return [
        JointActionCandidate(
            action_type=action_type,
            action_label=ACTION_LABELS.get(action_type, action_type),
            score=round(score * 100, 1),
            source="pose-only",
            reasons=_build_candidate_reasons(action_type, finish_priority, finish_reasons),
        )
        for action_type, score in ranked[:4]
    ]


def _rank_pose_prior(pose_prior: dict[str, float]) -> list[JointActionCandidate]:
    ranked = sorted(pose_prior.items(), key=lambda item: item[1], reverse=True)
    return [
        JointActionCandidate(
            action_type=action_type,
            action_label=ACTION_LABELS.get(action_type, action_type),
            score=round(score * 100, 1),
            source="pose-only",
            reasons=["未启用球与篮筐检测，当前结果基于姿态时序判定。"],
        )
        for action_type, score in ranked[:4]
    ]


def _pick_finish_action(score_map: dict[str, float], layup_boost: float, shoot_boost: float) -> str:
    layup_signal = score_map.get("layup", 0.0) + layup_boost * 0.4
    shoot_signal = score_map.get("shoot", 0.0) + shoot_boost * 0.4
    return "layup" if layup_signal >= shoot_signal else "shoot"


def _apply_decisive_finish_override(
    score_map: dict[str, float],
    finish_action: str,
    tail_features,
    layup_boost: float,
    shoot_boost: float,
) -> None:
    counterpart = "shoot" if finish_action == "layup" else "layup"
    decisive_bias = _finish_decisive_bias(finish_action, tail_features, layup_boost, shoot_boost)
    if decisive_bias < 0.18:
        return

    margin = 0.02 + min(0.08, decisive_bias * 0.18)
    score_map[finish_action] = _clamp01(max(score_map.get(finish_action, 0.0), score_map.get(counterpart, 0.0) + margin))
    score_map[counterpart] = _clamp01(score_map.get(counterpart, 0.0) - min(0.10, decisive_bias * 0.16))


def _finish_decisive_bias(
    finish_action: str,
    tail_features,
    layup_boost: float,
    shoot_boost: float,
) -> float:
    if finish_action == "layup":
        return _clamp01(
            max(0.0, layup_boost - shoot_boost) * 0.85
            + tail_features.one_arm_up_ratio * 0.34
            + tail_features.lead_knee_up_ratio * 0.22
            + tail_features.body_tilt_ratio * 0.12
            - tail_features.both_arms_up_ratio * 0.18
        )

    return _clamp01(
        max(0.0, shoot_boost - layup_boost) * 0.85
        + tail_features.both_arms_up_ratio * 0.34
        + tail_features.shot_event_ratio * 0.22
        + tail_features.above_head_ratio * 0.12
        - tail_features.one_arm_up_ratio * 0.18
    )


def _build_finish_reasons(
    finish_priority: float,
    finish_action: str,
    layup_boost: float,
    shoot_boost: float,
) -> list[str]:
    reasons = ["未启用球与篮筐检测，当前结果基于姿态时序判定。"]
    if finish_priority < 0.40:
        return reasons

    reasons.append("末段出现明显终结姿态，已优先提升终结动作权重。")
    if finish_action == "layup" and layup_boost >= 0.32:
        reasons.append("末段更接近上篮的单臂抬手或起步终结特征。")
    elif finish_action == "shoot" and shoot_boost >= 0.32:
        reasons.append("末段更接近投篮的双臂抬升或高点出手特征。")
    return reasons


def _build_candidate_reasons(
    action_type: str,
    finish_priority: float,
    finish_reasons: list[str],
) -> list[str]:
    reasons = [finish_reasons[0]]
    if action_type in {"layup", "shoot"} and finish_priority >= 0.40:
        reasons.extend(finish_reasons[1:])
    return reasons


def _tail_window_size(sample_count: int) -> int:
    if sample_count <= 0:
        return 0
    return max(4, min(8, sample_count // 2 or 1))


def _summarize_tail_finish(tail_samples: list[PoseSampleFrame]) -> _TailFinishSnapshot:
    finish_peak = 0.0
    layup_peak = 0.0
    shoot_peak = 0.0

    for sample in tail_samples:
        frame = _frame_pose_features(sample.keypoints)
        if frame is None:
            continue
        finish_peak = max(finish_peak, frame.finish_peak)
        layup_peak = max(layup_peak, frame.layup_peak)
        shoot_peak = max(shoot_peak, frame.shoot_peak)

    return _TailFinishSnapshot(finish_peak, layup_peak, shoot_peak)


@dataclass(frozen=True)
class _FramePoseFeatures:
    finish_peak: float
    layup_peak: float
    shoot_peak: float


def _frame_pose_features(keypoints: list[Keypoint]) -> _FramePoseFeatures | None:
    kp = {point.name: point for point in keypoints}
    required = (
        "nose",
        "left_shoulder",
        "right_shoulder",
        "left_wrist",
        "right_wrist",
        "left_hip",
        "right_hip",
        "left_knee",
        "right_knee",
    )
    if any(name not in kp for name in required):
        return None

    shoulder_mid_x = (kp["left_shoulder"].x + kp["right_shoulder"].x) / 2
    hip_mid_x = (kp["left_hip"].x + kp["right_hip"].x) / 2
    hip_mid_y = (kp["left_hip"].y + kp["right_hip"].y) / 2
    right_up = kp["right_wrist"].y < kp["right_shoulder"].y - 0.015
    left_up = kp["left_wrist"].y < kp["left_shoulder"].y - 0.015
    one_arm_up = right_up != left_up
    both_arms_up = right_up and left_up
    above_head = min(kp["left_wrist"].y, kp["right_wrist"].y) < kp["nose"].y + 0.02
    lead_knee_up = min(kp["left_knee"].y, kp["right_knee"].y) < hip_mid_y + 0.05
    body_tilt = abs(shoulder_mid_x - hip_mid_x) > 0.03
    hands_compact = abs(kp["left_wrist"].x - kp["right_wrist"].x) < 0.18
    wrists_level = abs(kp["left_wrist"].y - kp["right_wrist"].y) < 0.08

    finish_peak = (
        (0.38 if above_head else 0.0)
        + (0.28 if both_arms_up else 0.20 if one_arm_up else 0.0)
        + (0.18 if lead_knee_up else 0.0)
        + (0.12 if body_tilt else 0.0)
    )
    layup_peak = (
        (0.32 if one_arm_up else 0.14 if both_arms_up else 0.0)
        + (0.24 if lead_knee_up else 0.0)
        + (0.12 if body_tilt else 0.0)
        + (0.12 if above_head else 0.0)
    )
    shoot_peak = (
        (0.32 if both_arms_up else 0.0)
        + (0.26 if above_head else 0.0)
        + (0.10 if hands_compact else 0.0)
        + (0.10 if wrists_level else 0.0)
    )
    return _FramePoseFeatures(
        finish_peak=_clamp01(finish_peak),
        layup_peak=_clamp01(layup_peak),
        shoot_peak=_clamp01(shoot_peak),
    )


def _clamp01(value: float) -> float:
    return max(0.0, min(1.0, value))
