"""投票与融合确认规则 — v6 双层 ball-rim + 分层确认。"""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum

# 置信度阈值 (v6: 从 0.60/0.45 降至 0.40/0.25, 三样本校准零新增误判)
CONF_HIGH = 0.40
CONF_MED = 0.25


class VoteStrength(Enum):
    NONE = "none"
    WEAK = "weak"
    MEDIUM = "medium"
    STRONG = "strong"


class ConfirmLevel(Enum):
    """事件确认等级。strong+medium 进正式集锦，weak 只审计。"""
    STRONG = "strong"
    MEDIUM = "medium"
    WEAK = "weak"


@dataclass
class ScoringSignals:
    """一个候选窗口内的所有信号。"""
    strict_pass: bool = False
    loose_pass: bool = False
    ball_near_rim: bool = False   # 窗口内至少有一帧 ball 在 rim 附近
    shoot_votes: VoteStrength = VoteStrength.NONE
    made_votes: VoteStrength = VoteStrength.NONE

    @property
    def ball_rim_pass(self) -> bool:
        return self.strict_pass or self.loose_pass


@dataclass
class WindowFrame:
    """窗口内单帧数据缓存。"""
    frame_idx: int
    ball_pos: tuple[float, float] | None = None
    rim_pos: tuple[float, float] | None = None
    rim_size: tuple[float, float] | None = None
    shoot_conf: float = 0.0
    made_conf: float = 0.0


def count_shoot_votes(
    window: list[WindowFrame], conf_high: float = CONF_HIGH,
) -> VoteStrength:
    high = sum(1 for wf in window if wf.shoot_conf >= conf_high)
    if high >= 2:
        return VoteStrength.STRONG
    if high >= 1:
        return VoteStrength.WEAK
    return VoteStrength.NONE


def count_made_votes(
    window: list[WindowFrame],
    conf_high: float = CONF_HIGH,
    conf_med: float = CONF_MED,
) -> VoteStrength:
    high = sum(1 for wf in window if wf.made_conf >= conf_high)
    med = sum(1 for wf in window if wf.made_conf >= conf_med)
    if high >= 1:
        return VoteStrength.STRONG
    if med >= 2:
        return VoteStrength.MEDIUM
    return VoteStrength.NONE


def check_ball_near_rim(window: list[WindowFrame]) -> bool:
    """窗口内是否有至少一帧 ball 在 rim 附近。"""
    for wf in window:
        if wf.ball_pos is None or wf.rim_pos is None or wf.rim_size is None:
            continue
        bx, by = wf.ball_pos
        rx, ry = wf.rim_pos
        rw, rh = wf.rim_size
        if abs(bx - rx) <= 1.5 * rw and abs(by - ry) <= 2.0 * rh:
            return True
    return False


def check_strict_pass(window: list[WindowFrame]) -> bool:
    """严格三阶段穿筐：上方 → 进入 → 向下。"""
    above_frame = -1
    inside_frame = -1

    for wf in sorted(window, key=lambda w: w.frame_idx):
        if wf.ball_pos is None or wf.rim_pos is None or wf.rim_size is None:
            continue
        bx, by = wf.ball_pos
        rx, ry = wf.rim_pos
        rw, rh = wf.rim_size

        if abs(bx - rx) <= 1.0 * rw and by < ry - rh * 0.3:
            if above_frame < 0:
                above_frame = wf.frame_idx

        if above_frame >= 0 and wf.frame_idx > above_frame:
            if abs(bx - rx) <= rw * 0.85 and abs(by - ry) <= rh * 0.95:
                if inside_frame < 0:
                    inside_frame = wf.frame_idx

        if inside_frame >= 0 and wf.frame_idx > inside_frame:
            if by > ry + rh * 0.3 and (wf.frame_idx - inside_frame <= 6):
                return True

    return False


def check_loose_pass(window: list[WindowFrame]) -> bool:
    """低帧率容错两阶段：上方 → 下方，不要求进入中间区域。"""
    sorted_frames = sorted(window, key=lambda w: w.frame_idx)
    above_frame = -1
    above_idx = -1

    for i, wf in enumerate(sorted_frames):
        if wf.ball_pos is None or wf.rim_pos is None or wf.rim_size is None:
            continue
        bx, by = wf.ball_pos
        rx, ry = wf.rim_pos
        rw, rh = wf.rim_size

        # 阶段1: ball 在 rim 上方
        if abs(bx - rx) <= 1.5 * rw and by < ry - rh * 0.3:
            if above_frame < 0:
                above_frame = wf.frame_idx
                above_idx = i

    if above_frame < 0:
        return False

    # 阶段2: 后续 <=6 帧内 ball 到了 rim 下方
    for wf in sorted_frames[above_idx + 1:]:
        if wf.ball_pos is None or wf.rim_pos is None or wf.rim_size is None:
            continue
        if wf.frame_idx - above_frame > 6:
            break
        bx, by = wf.ball_pos
        rx, ry = wf.rim_pos
        rw, rh = wf.rim_size
        if abs(bx - rx) <= 1.5 * rw and by > ry + rh * 0.3:
            return True

    return False


def confirm_score(
    signals: ScoringSignals, fps: float,
) -> tuple[bool, ConfirmLevel | None, str]:
    """融合确认，返回 (confirmed, level, trigger_desc)。

    v5 核心原则: 必须有 made 信号才能进正式集锦。
    ball_rim_only 无法区分进球和弹框，降为 weak。

    分层:
    - strong: strict_pass + made
    - medium: loose_pass+made, near_rim+shoot+made
    - weak: ball_rim_only, made_only (都不进集锦)
    """
    has_made = signals.made_votes in (VoteStrength.STRONG, VoteStrength.MEDIUM)
    has_shoot = signals.shoot_votes in (VoteStrength.STRONG, VoteStrength.WEAK)

    # strong: strict 三阶段 + made
    if signals.strict_pass and has_made:
        return True, ConfirmLevel.STRONG, "strict_pass+made"

    # medium: loose 两阶段 + made
    if signals.loose_pass and has_made:
        return True, ConfirmLevel.MEDIUM, "loose_pass+made"

    # medium: ball 在 rim 附近 + shoot + made（三重信号）
    if signals.ball_near_rim and has_shoot and has_made:
        return True, ConfirmLevel.MEDIUM, "near_rim+shoot+made"

    # medium: ball 在 rim 附近 + made（无 shoot 但有进球信号）
    if signals.ball_near_rim and has_made:
        return True, ConfirmLevel.MEDIUM, "near_rim+made"

    # medium: ball 在 rim 附近 + shoot（无 made 但有投篮弧线空间证据）
    # v7: Roboflow made 模型漏检率高，放宽此分支避免大量进球被漏掉
    if signals.ball_near_rim and has_shoot:
        return True, ConfirmLevel.MEDIUM, "near_rim+shoot(no_made)"

    # medium: ball_rim_only — 有三阶段/两阶段穿筐的空间证据
    # v7: 从 weak 提升为 medium，穿筐轨迹本身已是较强进球信号
    if signals.strict_pass or signals.loose_pass:
        return True, ConfirmLevel.MEDIUM, "ball_rim_pass(no_made)"

    # weak: pure made_only（无空间证据）
    if has_made:
        return True, ConfirmLevel.WEAK, "made_only(audit)"

    # weak: ball 在 rim 附近但无任何投篮/进球信号
    if signals.ball_near_rim:
        return True, ConfirmLevel.WEAK, "near_rim_only(audit)"

    return False, None, ""


def compute_confidence(signals: ScoringSignals, level: ConfirmLevel) -> float:
    """根据信号和确认等级计算置信度。"""
    base = {
        ConfirmLevel.STRONG: 0.80,
        ConfirmLevel.MEDIUM: 0.55,
        ConfirmLevel.WEAK: 0.30,
    }[level]

    if signals.made_votes == VoteStrength.STRONG:
        base += 0.10
    if signals.shoot_votes == VoteStrength.STRONG:
        base += 0.05
    if signals.strict_pass:
        base += 0.05

    return min(1.0, base)
