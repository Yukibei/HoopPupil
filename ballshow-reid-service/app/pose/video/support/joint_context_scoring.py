from __future__ import annotations

from app.pose.classifier import ACTION_LABELS
from app.pose.video.joint_types import DetectorCue, JointActionCandidate, PoseSampleFrame
from app.pose.video.support.joint_context_metrics import summarize_detector_signals
from app.pose.video.support.pose_only_candidates import build_pose_only_candidates


def score_joint_candidates(
    pose_samples: list[PoseSampleFrame],
    pose_action: str,
    pose_score: float,
    pose_vote_map: dict[str, float],
    detector_cues: list[DetectorCue],
) -> list[JointActionCandidate]:
    pose_prior = {action: max(0.0, min(1.0, score)) for action, score in pose_vote_map.items()}
    pose_prior[pose_action] = max(pose_prior.get(pose_action, 0.0), max(0.0, min(1.0, pose_score / 100.0)))
    pose_finish_candidates = build_pose_only_candidates(pose_samples, pose_action, pose_score, pose_prior)
    if not detector_cues:
        return pose_finish_candidates

    metrics = summarize_detector_signals(detector_cues)
    layup_pose_support = max(
        pose_prior.get("layup", 0.0),
        (pose_prior.get("layup", 0.0) + pose_prior.get("shoot", 0.0)) * 0.75,
    )
    compact_clip = len(detector_cues) <= 24
    weak_rim_signal = (
        metrics.rim_visible_ratio < 0.18
        and metrics.rim_ratio < 0.18
        and metrics.finish_ratio < 0.08
    )
    release_only_finish = weak_rim_signal and metrics.release_ratio >= 0.34
    pose_finish_action, pose_finish_score, pose_finish_gap = summarize_pose_finish_candidates(pose_finish_candidates)
    shoot_release_weight = 0.10 if release_only_finish else 0.16
    shoot_late_release_weight = 0.06 if release_only_finish else 0.10
    layup_release_weight = 0.16 if release_only_finish else 0.14
    layup_late_release_weight = 0.18 if release_only_finish else 0.14

    score_map = {
        "shoot": (
            pose_prior.get("shoot", 0.0) * 0.52
            + metrics.release_ratio * shoot_release_weight
            + metrics.late_release_ratio * shoot_late_release_weight
            + metrics.control_ratio * 0.05
            + metrics.rim_ratio * (0.12 * metrics.rim_reliability)
            + metrics.finish_ratio * (0.04 * metrics.rim_reliability)
            + metrics.toward_rim_ratio * (0.04 * metrics.rim_reliability)
        ),
        "layup": (
            pose_prior.get("layup", 0.0) * 0.52
            + pose_prior.get("shoot", 0.0) * 0.08
            + metrics.release_ratio * layup_release_weight
            + metrics.late_release_ratio * layup_late_release_weight
            + metrics.control_ratio * 0.08
            + metrics.late_control_ratio * 0.06
            + metrics.finish_ratio * (0.08 * metrics.rim_reliability + 0.03)
            + metrics.late_finish_ratio * 0.04
            + metrics.rim_ratio * (0.05 * metrics.rim_reliability + 0.03)
            + metrics.toward_rim_ratio * (0.04 * metrics.rim_reliability + 0.03)
        ),
        "dunk": (
            pose_prior.get("dunk", 0.0) * 0.42
            + metrics.dunk_ratio * 0.34
            + metrics.rim_ratio * (0.14 * metrics.rim_reliability)
            + metrics.finish_ratio * (0.06 * metrics.rim_reliability)
            + metrics.toward_rim_ratio * (0.04 * metrics.rim_reliability)
        ),
        "pass": (
            pose_prior.get("pass", 0.0) * 0.40
            + metrics.pass_ratio * 0.14
            + metrics.away_from_rim_ratio * (0.10 * metrics.rim_reliability)
            + max(0.0, metrics.control_ratio - metrics.release_ratio) * 0.08
            + max(0.0, 0.25 - metrics.ball_visible_ratio) * 0.10
            - metrics.release_ratio * 0.08
            - metrics.toward_rim_ratio * 0.05
        ),
        "dribble": (
            pose_prior.get("dribble", 0.0) * 0.84
            + max(0.0, metrics.control_ratio - metrics.release_ratio) * 0.08
            + max(0.0, metrics.ball_visible_ratio - 0.35) * 0.06
            - metrics.release_ratio * 0.16
            - metrics.late_release_ratio * 0.12
            - metrics.finish_ratio * 0.16
            - max(0.0, layup_pose_support - 0.28) * 0.18
            - metrics.toward_rim_ratio * (0.06 * metrics.rim_reliability)
        ),
        "defend": pose_prior.get("defend", 0.0),
    }

    if pose_prior.get("layup", 0.0) + 0.06 >= pose_prior.get("pass", 0.0) and metrics.release_ratio >= 0.35:
        score_map["layup"] = min(1.0, score_map["layup"] + 0.08)
        score_map["pass"] = max(0.0, score_map["pass"] - 0.06)
    if metrics.rim_visible_ratio < 0.20 and metrics.release_ratio >= 0.40:
        score_map["layup"] = min(1.0, score_map["layup"] + 0.05)
        if pose_finish_action == "shoot" and pose_finish_gap >= 4.0:
            score_map["shoot"] = min(1.0, score_map["shoot"] + 0.02)
    if metrics.release_ratio >= 0.40 and metrics.pass_ratio < 0.18 and metrics.control_ratio >= 0.45:
        score_map["layup"] = min(1.0, score_map["layup"] + 0.09)
        score_map["shoot"] = min(1.0, score_map["shoot"] + 0.04)
        score_map["pass"] = max(0.0, score_map["pass"] - 0.08)
    if (
        compact_clip
        and metrics.late_release_ratio >= 0.34
        and metrics.late_control_ratio >= 0.45
        and layup_pose_support >= 0.34
    ):
        score_map["layup"] = min(1.0, score_map["layup"] + 0.10)
        score_map["shoot"] = min(1.0, score_map["shoot"] + 0.03)
        score_map["dribble"] = max(0.0, score_map["dribble"] - 0.10)
        score_map["pass"] = max(0.0, score_map["pass"] - 0.06)
    if release_only_finish:
        score_map["shoot"] = max(0.0, score_map["shoot"] - 0.04)
        if pose_finish_action == "layup":
            layup_bonus = 0.08
            if compact_clip:
                layup_bonus += 0.04
            if metrics.toward_rim_ratio >= 0.25:
                layup_bonus += 0.04
            if pose_finish_score >= 0.55:
                layup_bonus += 0.04
            if pose_finish_gap >= 6.0:
                layup_bonus += 0.04
            score_map["layup"] = min(1.0, score_map["layup"] + layup_bonus)
            score_map["shoot"] = max(0.0, score_map["shoot"] - 0.04)
            score_map["dribble"] = max(0.0, score_map["dribble"] - 0.06)

    ranked = sorted(score_map.items(), key=lambda item: item[1], reverse=True)
    return [
        JointActionCandidate(
            action_type=action_type,
            action_label=ACTION_LABELS.get(action_type, action_type),
            score=round(max(0.0, min(1.0, score)) * 100, 1),
            source="pose+ball+rim",
            reasons=_candidate_reasons(action_type, metrics),
        )
        for action_type, score in ranked[:4]
    ]


def fallback_candidate(action_type: str, pose_score: float) -> JointActionCandidate:
    return JointActionCandidate(
        action_type=action_type,
        action_label=ACTION_LABELS.get(action_type, action_type),
        score=round(pose_score, 1),
        source="pose-only",
        reasons=["未启用球与篮筐检测，当前沿用姿态识别结果。"],
    )


def summarize_pose_finish_candidates(candidates: list[JointActionCandidate]) -> tuple[str, float, float]:
    if not candidates:
        return "unknown", 0.0, 0.0
    top = candidates[0]
    second_score = candidates[1].score if len(candidates) > 1 else 0.0
    return top.action_type, top.score / 100.0, max(0.0, top.score - second_score)


def _candidate_reasons(action_type: str, metrics) -> list[str]:
    if action_type == "dunk":
        return [f"高位终结窗口 {round(metrics.dunk_ratio * 100)}%", f"向筐收束 {round(metrics.toward_rim_ratio * 100)}%"]
    if action_type == "layup":
        return [f"近筐终结窗口 {round(metrics.finish_ratio * 100)}%", f"上篮路径 {round(metrics.toward_rim_ratio * 100)}%"]
    if action_type == "pass":
        return [f"胸前出球窗口 {round(metrics.pass_ratio * 100)}%", f"落点外散 {round(metrics.away_from_rim_ratio * 100)}%"]
    if action_type == "shoot":
        return [f"出手窗口 {round(metrics.release_ratio * 100)}%", f"向筐收束 {round(metrics.toward_rim_ratio * 100)}%"]
    return [f"姿态先验指向 {ACTION_LABELS.get(action_type, action_type)}"]
