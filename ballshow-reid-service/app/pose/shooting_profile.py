"""ShootingProfile -- aggregate multiple shooting analyses into a player profile.

Summarizes angle statistics, consistency, strengths/weaknesses, and
generates personalized training suggestions.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field

import numpy as np

from app.pose.shooting_analyzer import ShootingComparison

logger = logging.getLogger(__name__)


@dataclass
class ProfileCard:
    """Aggregated personal shooting profile."""
    total_shots: int
    avg_similarity: float                          # 0-100
    consistency_score: float                       # 0-100
    joint_avg_deviation: dict[str, float]          # mean DTW deviation per joint (degrees)
    joint_std_deviation: dict[str, float]          # std of DTW deviation per joint
    joint_avg_similarity: dict[str, float]         # mean DTW similarity per joint
    strongest_joint: str
    weakest_joint: str
    suggestions: list[str] = field(default_factory=list)


class ShootingProfileBuilder:
    """Build a ``ProfileCard`` from a list of ``ShootingComparison`` records."""

    def build(self, records: list[ShootingComparison]) -> ProfileCard:
        if not records:
            return ProfileCard(
                total_shots=0,
                avg_similarity=0.0,
                consistency_score=0.0,
                joint_avg_deviation={},
                joint_std_deviation={},
                joint_avg_similarity={},
                strongest_joint="",
                weakest_joint="",
                suggestions=["No shooting records available."],
            )

        # Collect per-joint similarity and deviation across all records
        all_joints: set[str] = set()
        for r in records:
            all_joints.update(r.joint_similarities.keys())

        joint_sims: dict[str, list[float]] = {j: [] for j in all_joints}
        joint_devs: dict[str, list[float]] = {j: [] for j in all_joints}

        for r in records:
            for j in all_joints:
                if j in r.joint_similarities:
                    joint_sims[j].append(r.joint_similarities[j])
                if j in r.joint_deviations:
                    joint_devs[j].append(r.joint_deviations[j])

        # Averages
        joint_avg_sim = {
            j: round(float(np.mean(v)), 1) if v else 0.0
            for j, v in joint_sims.items()
        }
        joint_avg_dev = {
            j: round(float(np.mean(v)), 1) if v else 0.0
            for j, v in joint_devs.items()
        }
        joint_std_dev = {
            j: round(float(np.std(v)), 1) if len(v) > 1 else 0.0
            for j, v in joint_devs.items()
        }

        # Overall
        all_sims = [r.overall_similarity for r in records]
        avg_similarity = round(float(np.mean(all_sims)), 1)

        # Consistency: inverse of coefficient of variation of overall similarity
        if len(all_sims) > 1 and np.mean(all_sims) > 0:
            cv = float(np.std(all_sims) / np.mean(all_sims))
            consistency_score = round(max(0.0, 100.0 * (1.0 - cv)), 1)
        else:
            consistency_score = 100.0

        # Strongest / weakest
        strongest = max(joint_avg_sim, key=joint_avg_sim.get, default="")  # type: ignore[arg-type]
        weakest = min(joint_avg_sim, key=joint_avg_sim.get, default="")    # type: ignore[arg-type]

        # Suggestions
        suggestions = self._build_suggestions(
            avg_similarity, consistency_score, joint_avg_sim, weakest,
        )

        return ProfileCard(
            total_shots=len(records),
            avg_similarity=avg_similarity,
            consistency_score=consistency_score,
            joint_avg_deviation=joint_avg_dev,
            joint_std_deviation=joint_std_dev,
            joint_avg_similarity=joint_avg_sim,
            strongest_joint=strongest,
            weakest_joint=weakest,
            suggestions=suggestions,
        )

    @staticmethod
    def _build_suggestions(
        avg_sim: float,
        consistency: float,
        joint_sims: dict[str, float],
        weakest: str,
    ) -> list[str]:
        tips: list[str] = []

        if avg_sim < 60:
            tips.append("整体与标准动作差距较大，建议从基本投篮姿势重新训练。")
        elif avg_sim < 80:
            tips.append("投篮姿态有一定基础，重点纠正薄弱环节可快速提升。")
        else:
            tips.append("投篮姿态与标准动作高度吻合，保持现有训练节奏。")

        if consistency < 70:
            tips.append("动作一致性偏低，建议进行重复性定点投篮练习，强化肌肉记忆。")

        if weakest:
            label = weakest.replace("_", " ").replace("right ", "").replace("left ", "")
            sim = joint_sims.get(weakest, 0)
            tips.append(f"最薄弱环节: {label}（相似度 {sim:.0f}%），建议针对性强化。")

        return tips
