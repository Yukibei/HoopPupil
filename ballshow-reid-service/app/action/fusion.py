"""PP-TSM 与现有动作识别系统的融合策略。"""

from __future__ import annotations

import logging

from app.action.label_map import PPTSM_TO_POSE, get_pose_label
from app.action.schemas import ActionPrediction, FusedActionResult

logger = logging.getLogger(__name__)

# PP-TSM 高置信度阈值：超过此值直接采用 PP-TSM 结果
_HIGH_CONFIDENCE_THRESHOLD = 0.85


def fuse_with_temporal(
    temporal_vote_map: dict[str, float],
    pptsm: ActionPrediction,
    *,
    temporal_weight: float = 0.40,
    pptsm_weight: float = 0.60,
) -> dict[str, float]:
    """将 PP-TSM 预测融合到时序投票结果中。

    策略:
    1. PP-TSM 7 类映射到 pose 6 类空间
    2. 加权融合投票分数
    3. PP-TSM 高置信度时直接主导

    Returns:
        融合后的 pose 6 类空间投票 dict
    """
    pose_type = PPTSM_TO_POSE.get(pptsm.action_type, "unknown")
    if pptsm.action_type == "unknown" or pose_type == "unknown":
        return dict(temporal_vote_map)

    # PP-TSM 置信度极高时直接主导
    if pptsm.confidence >= _HIGH_CONFIDENCE_THRESHOLD:
        fused = {action: score * 0.3 for action, score in temporal_vote_map.items()}
        fused[pose_type] = max(fused.get(pose_type, 0.0), pptsm.confidence)
        return fused

    # 常规加权融合
    fused: dict[str, float] = {}
    all_actions = set(temporal_vote_map.keys())
    all_actions.add(pose_type)

    for action in all_actions:
        temporal_score = temporal_vote_map.get(action, 0.0)
        pptsm_score = pptsm.confidence if action == pose_type else 0.0
        fused[action] = temporal_score * temporal_weight + pptsm_score * pptsm_weight

    return fused


def fuse_shot_detection(
    rule_action_type: str,
    rule_score: float,
    pptsm: ActionPrediction,
    *,
    rule_weight: float = 0.35,
    pptsm_weight: float = 0.65,
) -> FusedActionResult:
    """规则分类器 + PP-TSM 融合用于投篮检测。

    PP-TSM 能区分 three_pointer / two_pointer / free_throw，
    提供比规则分类器更细粒度的投篮类型信息。
    """
    pose_type = PPTSM_TO_POSE.get(pptsm.action_type, "unknown")
    if pptsm.action_type == "unknown" or pose_type == "unknown":
        return FusedActionResult(
            action_type=rule_action_type,
            action_label=get_pose_label(rule_action_type),
            confidence=rule_score,
            detail_type="unknown",
            detail_label="未知",
            pptsm_confidence=pptsm.confidence,
            rule_confidence=rule_score,
        )

    # 两路一致（都认为是投篮类动作）
    if rule_action_type == "shoot" and pose_type == "shoot":
        fused_conf = rule_score * rule_weight + pptsm.confidence * pptsm_weight
        return FusedActionResult(
            action_type="shoot",
            action_label="投篮",
            confidence=min(1.0, fused_conf * 1.1),  # 一致性加成
            detail_type=pptsm.action_type,
            detail_label=pptsm.action_label,
            pptsm_confidence=pptsm.confidence,
            rule_confidence=rule_score,
        )

    # PP-TSM 认为是扣篮
    if pptsm.action_type == "dunk" and pptsm.confidence > 0.7:
        return FusedActionResult(
            action_type="dunk",
            action_label="扣篮",
            confidence=pptsm.confidence,
            detail_type="dunk",
            detail_label="扣篮",
            pptsm_confidence=pptsm.confidence,
            rule_confidence=rule_score,
        )

    # PP-TSM 高置信度覆盖规则分类器
    if pptsm.confidence >= _HIGH_CONFIDENCE_THRESHOLD:
        return FusedActionResult(
            action_type=pose_type,
            action_label=get_pose_label(pose_type),
            confidence=pptsm.confidence,
            detail_type=pptsm.action_type,
            detail_label=pptsm.action_label,
            pptsm_confidence=pptsm.confidence,
            rule_confidence=rule_score,
        )

    # 冲突时取置信度更高的一方
    if rule_score >= pptsm.confidence:
        return FusedActionResult(
            action_type=rule_action_type,
            action_label=get_pose_label(rule_action_type),
            confidence=rule_score,
            detail_type=pptsm.action_type,
            detail_label=pptsm.action_label,
            pptsm_confidence=pptsm.confidence,
            rule_confidence=rule_score,
        )
    else:
        return FusedActionResult(
            action_type=pose_type,
            action_label=get_pose_label(pose_type),
            confidence=pptsm.confidence,
            detail_type=pptsm.action_type,
            detail_label=pptsm.action_label,
            pptsm_confidence=pptsm.confidence,
            rule_confidence=rule_score,
        )


def merge_to_pose_space(pptsm: ActionPrediction) -> tuple[str, str, float]:
    """将 PP-TSM 7 类结果映射到 pose 6 类空间。

    Returns:
        (pose_action_type, pose_action_label, confidence)
    """
    pose_type = PPTSM_TO_POSE.get(pptsm.action_type, "unknown")
    pose_label = get_pose_label(pose_type)
    return pose_type, pose_label, pptsm.confidence
