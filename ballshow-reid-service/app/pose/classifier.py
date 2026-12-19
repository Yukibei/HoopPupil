from __future__ import annotations

import logging
import math
from dataclasses import dataclass

from app.pose.schemas import ActionResult, Keypoint

logger = logging.getLogger(__name__)

ACTION_LABELS: dict[str, str] = {
    "shoot": "投篮",
    "dribble": "运球",
    "pass": "传球",
    "defend": "防守",
    "layup": "上篮",
    "dunk": "扣篮",
}

ACTION_STEPS: dict[str, list[str]] = {
    "shoot": ["准备姿势：双脚与肩同宽", "屈膝蓄力：重心下沉", "起跳出手：手臂伸展", "手腕下压跟随：食指指向篮筐"],
    "dribble": ["低重心站位", "手指触球，手腕发力", "球体反弹至腰部以下", "眼睛抬头观察场上形势"],
    "pass": ["双手持球于胸前", "判断队友位置", "手臂前推发力传球", "传球后手指指向目标"],
    "defend": ["屈膝降低重心", "双手展开保持平衡", "脚步横向移动", "保持与进攻者适当距离"],
    "layup": ["持球突破启动", "跨大步接球（第一步）", "起跳步（第二步）", "单手挑篮或反手上篮"],
    "dunk": ["加速助跑积蓄动能", "最后一步大跨蓄力", "双脚或单脚起跳腾空", "双手或单手持球扣入篮筐"],
}


@dataclass(frozen=True)
class _Vec2:
    x: float
    y: float


def _angle_between(a: Keypoint, b: Keypoint, c: Keypoint) -> float:
    v1 = _Vec2(a.x - b.x, a.y - b.y)
    v2 = _Vec2(c.x - b.x, c.y - b.y)
    dot = v1.x * v2.x + v1.y * v2.y
    mag1 = math.sqrt(v1.x ** 2 + v1.y ** 2)
    mag2 = math.sqrt(v2.x ** 2 + v2.y ** 2)
    if mag1 < 1e-8 or mag2 < 1e-8:
        return 0.0
    cos_val = max(-1.0, min(1.0, dot / (mag1 * mag2)))
    return math.degrees(math.acos(cos_val))


def _midpoint(a: Keypoint, b: Keypoint) -> _Vec2:
    return _Vec2((a.x + b.x) / 2, (a.y + b.y) / 2)


def _clamp01(value: float) -> float:
    return max(0.0, min(1.0, value))


def _avg_confidence(keypoints: list[Keypoint]) -> float:
    return sum(kp.confidence for kp in keypoints) / max(len(keypoints), 1)


def _is_above(a: Keypoint, b: Keypoint, margin: float = 0.0) -> bool:
    return a.y + margin < b.y


class ActionClassifier:
    def classify(self, keypoints: list[Keypoint]) -> ActionResult:
        avg_conf = _avg_confidence(keypoints)
        if avg_conf < 0.1:
            return ActionResult(
                action_type="unknown",
                action_label="未识别",
                action_score=0.0,
                action_steps=["未能检测到有效姿态"],
            )

        scores = self.score_actions(keypoints)
        best_action = max(scores, key=scores.get)
        final_score = min(100.0, scores[best_action] * avg_conf * 100)

        logger.debug("动作分类结果: %s (%.1f), 各项=%s", best_action, final_score, scores)
        return ActionResult(
            action_type=best_action,
            action_label=ACTION_LABELS.get(best_action, "未知"),
            action_score=final_score,
            action_steps=ACTION_STEPS.get(best_action, []),
        )

    def score_actions(self, keypoints: list[Keypoint]) -> dict[str, float]:
        kp = {item.name: item for item in keypoints}
        return {
            "shoot": self._score_shoot(kp),
            "dribble": self._score_dribble(kp),
            "pass": self._score_pass(kp),
            "defend": self._score_defend(kp),
            "layup": self._score_layup(kp),
            "dunk": self._score_dunk(kp),
        }

    def _score_shoot(self, kp: dict[str, Keypoint]) -> float:
        score = 0.0
        r_up = _is_above(kp["right_wrist"], kp["right_shoulder"])
        l_up = _is_above(kp["left_wrist"], kp["left_shoulder"])
        if r_up and l_up:
            score += 0.42
        elif r_up or l_up:
            score += 0.16

        r_elbow_angle = _angle_between(kp["right_shoulder"], kp["right_elbow"], kp["right_wrist"])
        l_elbow_angle = _angle_between(kp["left_shoulder"], kp["left_elbow"], kp["left_wrist"])
        elbow_angle = min(r_elbow_angle, l_elbow_angle)
        if elbow_angle < 120:
            score += 0.26
        if elbow_angle < 90:
            score += 0.16

        wrist_height_diff = abs(kp["right_wrist"].y - kp["left_wrist"].y)
        if wrist_height_diff < 0.08:
            score += 0.18
        elif wrist_height_diff < 0.12:
            score += 0.10

        knee_angle = _angle_between(kp["right_hip"], kp["right_knee"], kp["right_ankle"])
        if 140 < knee_angle < 175:
            score += 0.12

        knee_diff = abs(kp["left_knee"].y - kp["right_knee"].y)
        if knee_diff > 0.12:
            score -= 0.22

        shoulder_mid = _midpoint(kp["left_shoulder"], kp["right_shoulder"])
        hip_mid = _midpoint(kp["left_hip"], kp["right_hip"])
        chest_y = (shoulder_mid.y + hip_mid.y) / 2
        both_hands_chest = (
            abs(kp["right_wrist"].y - chest_y) < 0.08
            and abs(kp["left_wrist"].y - chest_y) < 0.08
        )
        if both_hands_chest:
            score -= 0.18
        return _clamp01(score)

    def _score_dribble(self, kp: dict[str, Keypoint]) -> float:
        score = 0.0
        hip_mid = _midpoint(kp["left_hip"], kp["right_hip"])
        shoulder_mid = _midpoint(kp["left_shoulder"], kp["right_shoulder"])
        wrist_below = kp["right_wrist"].y > hip_mid.y or kp["left_wrist"].y > hip_mid.y
        if wrist_below:
            score += 0.40
        trunk_lean = hip_mid.y - shoulder_mid.y
        if 0 < trunk_lean < 0.15:
            score += 0.28
        knee_angle = _angle_between(kp["right_hip"], kp["right_knee"], kp["right_ankle"])
        if knee_angle < 160:
            score += 0.28
        return _clamp01(score)

    def _score_pass(self, kp: dict[str, Keypoint]) -> float:
        score = 0.0
        shoulder_mid = _midpoint(kp["left_shoulder"], kp["right_shoulder"])
        hip_mid = _midpoint(kp["left_hip"], kp["right_hip"])
        chest_y = (shoulder_mid.y + hip_mid.y) / 2
        chest_band = max(0.055, abs(hip_mid.y - shoulder_mid.y) * 0.32)

        r_near_chest = abs(kp["right_wrist"].y - chest_y) < chest_band
        l_near_chest = abs(kp["left_wrist"].y - chest_y) < chest_band
        hands_compact = abs(kp["right_wrist"].x - kp["left_wrist"].x) < 0.18
        no_hand_up = (
            not _is_above(kp["right_wrist"], kp["right_shoulder"], 0.015)
            and not _is_above(kp["left_wrist"], kp["left_shoulder"], 0.015)
        )

        r_elbow_angle = _angle_between(kp["right_shoulder"], kp["right_elbow"], kp["right_wrist"])
        l_elbow_angle = _angle_between(kp["left_shoulder"], kp["left_elbow"], kp["left_wrist"])
        elbows_balanced = (
            55 < r_elbow_angle < 150
            and 55 < l_elbow_angle < 150
            and abs(r_elbow_angle - l_elbow_angle) < 30
        )

        knee_diff = abs(kp["left_knee"].y - kp["right_knee"].y)
        wrist_height_diff = abs(kp["right_wrist"].y - kp["left_wrist"].y)
        body_tilt = abs(shoulder_mid.x - hip_mid.x)

        if r_near_chest and l_near_chest and hands_compact:
            score += 0.32
        elif r_near_chest and l_near_chest:
            score += 0.18
        if hands_compact:
            score += 0.14
        if elbows_balanced:
            score += 0.12
        if no_hand_up:
            score += 0.08
        if knee_diff < 0.06:
            score += 0.06
        if wrist_height_diff < 0.08:
            score += 0.05

        if not no_hand_up:
            score -= 0.36
        if knee_diff > 0.08:
            score -= 0.32
        if wrist_height_diff > 0.10:
            score -= 0.22
        if body_tilt > 0.03:
            score -= 0.12
        return _clamp01(score)

    def _score_defend(self, kp: dict[str, Keypoint]) -> float:
        score = 0.0
        r_knee = _angle_between(kp["right_hip"], kp["right_knee"], kp["right_ankle"])
        l_knee = _angle_between(kp["left_hip"], kp["left_knee"], kp["left_ankle"])
        if r_knee < 160 and l_knee < 160:
            score += 0.40
        wrist_spread = abs(kp["right_wrist"].x - kp["left_wrist"].x)
        if wrist_spread > 0.30:
            score += 0.35
        shoulder_y = min(kp["left_shoulder"].y, kp["right_shoulder"].y)
        hip_y = max(kp["left_hip"].y, kp["right_hip"].y)
        both_mid = shoulder_y < kp["right_wrist"].y < hip_y and shoulder_y < kp["left_wrist"].y < hip_y
        if both_mid:
            score += 0.25
        return _clamp01(score)

    def _score_layup(self, kp: dict[str, Keypoint]) -> float:
        score = 0.0
        knee_diff = abs(kp["left_knee"].y - kp["right_knee"].y)
        if knee_diff > 0.10:
            score += 0.46
        elif knee_diff > 0.08:
            score += 0.30

        r_up = _is_above(kp["right_wrist"], kp["right_shoulder"], 0.015)
        l_up = _is_above(kp["left_wrist"], kp["left_shoulder"], 0.015)
        hand_high = min(kp["left_wrist"].y, kp["right_wrist"].y) < min(kp["left_shoulder"].y, kp["right_shoulder"].y) - 0.08
        if r_up != l_up:
            score += 0.34
        elif r_up and l_up:
            score += 0.08
        if hand_high and knee_diff > 0.08:
            score += 0.18

        wrist_height_gap = abs(kp["left_wrist"].y - kp["right_wrist"].y)
        if wrist_height_gap > 0.15:
            score += 0.22
        elif wrist_height_gap > 0.12:
            score += 0.17

        shoulder_mid = _midpoint(kp["left_shoulder"], kp["right_shoulder"])
        hip_mid = _midpoint(kp["left_hip"], kp["right_hip"])
        lateral_tilt = abs(shoulder_mid.x - hip_mid.x)
        if lateral_tilt > 0.035:
            score += 0.18
        elif lateral_tilt > 0.02:
            score += 0.12

        leading_knee_y = min(kp["left_knee"].y, kp["right_knee"].y)
        if leading_knee_y < hip_mid.y + 0.05:
            score += 0.16

        chest_y = (shoulder_mid.y + hip_mid.y) / 2
        both_hands_chest = (
            abs(kp["right_wrist"].y - chest_y) < 0.06
            and abs(kp["left_wrist"].y - chest_y) < 0.06
        )
        if both_hands_chest:
            score -= 0.28
        if r_up and l_up and wrist_height_gap < 0.08:
            score -= 0.10
        return _clamp01(score)

    def _score_dunk(self, kp: dict[str, Keypoint]) -> float:
        score = 0.0
        nose_y = kp["nose"].y
        r_above_head = kp["right_wrist"].y < nose_y
        l_above_head = kp["left_wrist"].y < nose_y
        if r_above_head and l_above_head:
            score += 0.40
        elif r_above_head or l_above_head:
            score += 0.15

        r_body_angle = _angle_between(kp["right_shoulder"], kp["right_hip"], kp["right_knee"])
        if r_body_angle > 160:
            score += 0.30
        r_knee_angle = _angle_between(kp["right_hip"], kp["right_knee"], kp["right_ankle"])
        if r_knee_angle > 160:
            score += 0.30
        return _clamp01(score)
