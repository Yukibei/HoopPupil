"""计分系统 — 基础分 + Combo 加成。"""

from __future__ import annotations

BASE_SCORE = 10
COMBO_MULTIPLIER = 0.1      # 每连击 +10%
COMBO_5_BONUS = 50           # 连续5命中奖励
PERFECT_BONUS = 5            # 完美姿势额外加分


class Scorer:
    """计分器。"""

    @staticmethod
    def calculate_hit_score(combo: int, perfect: bool = False) -> int:
        """计算单次命中得分。"""
        multiplier = 1.0 + combo * COMBO_MULTIPLIER
        score = int(BASE_SCORE * multiplier)
        if perfect:
            score += PERFECT_BONUS
        return score

    @staticmethod
    def combo_bonus(combo: int) -> int:
        """连击里程碑奖励。"""
        if combo > 0 and combo % 5 == 0:
            return COMBO_5_BONUS
        return 0
