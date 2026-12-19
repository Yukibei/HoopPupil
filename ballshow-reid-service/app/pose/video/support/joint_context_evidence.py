from __future__ import annotations

from app.pose.video.joint_types import DetectorCue, JointActionCandidate, JointEvidence
from app.pose.video.support.joint_context_metrics import DetectorSignalMetrics, summarize_detector_signals


def build_joint_evidence(
    pose_action: str,
    pose_score: float,
    final_candidate: JointActionCandidate,
    candidates: list[JointActionCandidate],
    detector_cues: list[DetectorCue],
) -> JointEvidence:
    metrics = summarize_detector_signals(detector_cues)
    confidence_level, is_uncertain, uncertain_reason, top_gap = _build_confidence_snapshot(
        final_candidate=final_candidate,
        candidates=candidates,
        detector_cues=detector_cues,
        metrics=metrics,
    )
    primary_evidence = _build_primary_evidence(final_candidate=final_candidate, top_gap=top_gap, metrics=metrics)
    missing_evidence = _build_missing_evidence(
        final_candidate=final_candidate,
        top_gap=top_gap,
        detector_cues=detector_cues,
        metrics=metrics,
    )
    secondary_candidate = candidates[1] if len(candidates) > 1 else None
    notes = [
        _format_ratio_note("球体可见", metrics.ball_visible_ratio),
        _format_ratio_note("篮筐可见", metrics.rim_visible_ratio),
        _format_ratio_note("出手窗口", metrics.release_ratio),
        _format_ratio_note("近筐阶段", metrics.rim_ratio),
        _format_ratio_note("向筐趋势", metrics.toward_rim_ratio),
    ]
    notes.extend(primary_evidence[:3])
    notes.extend([f"待补强: {item}" for item in missing_evidence[:2]])
    notes.extend(final_candidate.reasons)

    if not detector_cues:
        summary = "当前仅基于姿态时序做动作判断，适合快速初筛，建议结合球与篮筐检测后再确认。"
    elif is_uncertain and uncertain_reason:
        summary = f"联合复核更接近“{final_candidate.action_label}”，但当前为{confidence_level}置信，{uncertain_reason}。"
    else:
        summary = f"联合复核更接近“{final_candidate.action_label}”，当前为{confidence_level}置信，动作证据链相对完整。"

    return JointEvidence(
        detector_enabled=bool(detector_cues),
        pose_action=pose_action,
        pose_score=round(pose_score, 1),
        final_action=final_candidate.action_type,
        final_label=final_candidate.action_label,
        ball_visible_ratio=round(metrics.ball_visible_ratio, 4),
        rim_visible_ratio=round(metrics.rim_visible_ratio, 4),
        release_ratio=round(metrics.release_ratio, 4),
        rim_approach_ratio=round(metrics.rim_ratio, 4),
        finish_ratio=round(metrics.finish_ratio, 4),
        confidence_level=confidence_level,
        is_uncertain=is_uncertain,
        uncertain_reason=uncertain_reason,
        top_gap=top_gap,
        primary_evidence=primary_evidence,
        missing_evidence=missing_evidence,
        secondary_candidate=secondary_candidate,
        summary=summary,
        key_notes=notes,
    )


def _build_confidence_snapshot(
    *,
    final_candidate: JointActionCandidate,
    candidates: list[JointActionCandidate],
    detector_cues: list[DetectorCue],
    metrics: DetectorSignalMetrics,
) -> tuple[str, bool, str, float]:
    secondary_score = candidates[1].score if len(candidates) > 1 else 0.0
    top_gap = round(max(0.0, final_candidate.score - secondary_score), 1)
    if not detector_cues:
        return "low", True, "缺少球与篮筐联合检测，当前结果只可作为姿态初筛参考", top_gap

    missing_evidence = _build_missing_evidence(
        final_candidate=final_candidate,
        top_gap=top_gap,
        detector_cues=detector_cues,
        metrics=metrics,
    )
    confidence_score = 0.0
    confidence_score += 1.0 if metrics.ball_visible_ratio >= 0.55 else 0.5 if metrics.ball_visible_ratio >= 0.35 else 0.0
    confidence_score += 1.0 if top_gap >= 12.0 else 0.5 if top_gap >= 6.0 else 0.0

    if final_candidate.action_type in {"layup", "shoot", "dunk"}:
        confidence_score += 1.0 if metrics.release_ratio >= 0.34 else 0.5 if metrics.release_ratio >= 0.20 else 0.0
        near_rim_signal = max(
            metrics.rim_visible_ratio,
            metrics.rim_ratio,
            metrics.toward_rim_ratio,
            metrics.finish_ratio,
        )
        confidence_score += 1.0 if near_rim_signal >= 0.35 else 0.5 if near_rim_signal >= 0.18 else 0.0
        if final_candidate.action_type == "layup" and metrics.release_ratio >= 0.30 and (
            metrics.toward_rim_ratio >= 0.25 or metrics.finish_ratio >= 0.08
        ):
            confidence_score += 0.4
    else:
        confidence_score += 1.0 if len(missing_evidence) == 0 else 0.4 if len(missing_evidence) <= 1 else 0.0

    if len(missing_evidence) >= 3:
        confidence_score -= 1.0
    elif len(missing_evidence) == 2:
        confidence_score -= 0.5

    if confidence_score >= 3.2 and top_gap >= 8.0 and len(missing_evidence) <= 1:
        confidence_level = "high"
    elif confidence_score >= 1.8 and top_gap >= 4.0:
        confidence_level = "medium"
    else:
        confidence_level = "low"

    uncertain_triggers: list[str] = []
    if top_gap < 6.0:
        uncertain_triggers.append("主次候选分差过小")
    if final_candidate.action_type in {"layup", "shoot", "dunk"} and metrics.release_ratio < 0.20:
        uncertain_triggers.append("缺少稳定出手窗口")
    if (
        final_candidate.action_type in {"layup", "shoot", "dunk"}
        and metrics.rim_visible_ratio < 0.12
        and metrics.rim_ratio < 0.25
    ):
        uncertain_triggers.append("缺少稳定篮筐或近筐证据")
    if metrics.ball_visible_ratio < 0.35:
        uncertain_triggers.append("持球轨迹不连续")
    if len(missing_evidence) >= 2:
        uncertain_triggers.append("关键证据链不完整")

    is_uncertain = confidence_level == "low" or bool(uncertain_triggers)
    uncertain_reason = "；".join(dict.fromkeys(uncertain_triggers[:2])) if is_uncertain else ""
    return confidence_level, is_uncertain, uncertain_reason, top_gap


def _build_primary_evidence(
    *,
    final_candidate: JointActionCandidate,
    top_gap: float,
    metrics: DetectorSignalMetrics,
) -> list[str]:
    items: list[str] = []
    if top_gap >= 8.0:
        items.append(f"主候选领先 {top_gap:.1f} 分")
    if metrics.ball_visible_ratio >= 0.55:
        items.append(f"持球轨迹可见 {round(metrics.ball_visible_ratio * 100)}%")
    if final_candidate.action_type in {"layup", "shoot", "dunk"}:
        if metrics.release_ratio >= 0.28:
            items.append(f"出手窗口命中 {round(metrics.release_ratio * 100)}%")
        if metrics.rim_visible_ratio >= 0.18 or metrics.rim_ratio >= 0.28:
            items.append(f"近筐证据命中 {round(max(metrics.rim_visible_ratio, metrics.rim_ratio) * 100)}%")
        if metrics.toward_rim_ratio >= 0.28:
            items.append(f"向筐趋势 {round(metrics.toward_rim_ratio * 100)}%")
        if metrics.finish_ratio >= 0.10:
            items.append(f"终结窗口命中 {round(metrics.finish_ratio * 100)}%")
    return items[:4]


def _build_missing_evidence(
    *,
    final_candidate: JointActionCandidate,
    top_gap: float,
    detector_cues: list[DetectorCue],
    metrics: DetectorSignalMetrics,
) -> list[str]:
    missing: list[str] = []
    if not detector_cues:
        return ["缺少球与篮筐联合检测"]
    if metrics.ball_visible_ratio < 0.35:
        missing.append("持球轨迹不连续")
    if top_gap < 6.0:
        missing.append("主次动作分差过小")
    if top_gap < 8.0 and metrics.release_ratio < 0.20:
        missing.append("释放节点不清晰")
    if top_gap < 8.0 and metrics.rim_visible_ratio < 0.12 and metrics.toward_rim_ratio < 0.25:
        missing.append("空间参照不足")
    if final_candidate.action_type in {"layup", "shoot", "dunk"}:
        if metrics.release_ratio < 0.28:
            missing.append("缺少清晰出手窗口")
        if metrics.rim_visible_ratio < 0.12 and metrics.rim_ratio < 0.25:
            missing.append("篮筐或近筐证据不足")
        if metrics.toward_rim_ratio < 0.25 and metrics.finish_ratio < 0.08:
            missing.append("球路收束不稳定")
    return missing


def _format_ratio_note(label: str, ratio: float) -> str:
    return f"{label} {round(ratio * 100)}%"
