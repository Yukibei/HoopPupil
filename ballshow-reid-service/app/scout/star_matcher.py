"""四维度加权对标引擎 —— 将用户画像与球星数据进行多维度匹配。

四个维度及权重:
    1. 身体天赋(40%): 身高/臂展/体型 vs 球星体测数据
    2. 技术动作(30%): 动作评分 + 动作类型与球星技术特征的契合度
    3. 球风风格(20%): 标签向量余弦相似度
    4. 球场能力(10%): 动作类型推断能力倾向

时间复杂度: O(S * D), S 为球星数量, D = 8 风格维度
空间复杂度: O(S)
"""

from __future__ import annotations

import math
import logging

from app.pose.schemas import Keypoint
from app.scout.schemas import (
    BodyEstimation,
    DimensionMatch,
    StarMatchResult,
    StyleProfile,
)
from app.scout.style_classifier import STYLE_DIMENSIONS

logger = logging.getLogger(__name__)

# 维度权重
_WEIGHTS: dict[str, float] = {
    "body": 0.4,
    "tech": 0.3,
    "style": 0.2,
    "court": 0.1,
}

# 高斯衰减参数: score = 100 * exp(-(diff/sigma)^2)
_HEIGHT_SIGMA = 12.0   # 身高差异标准差 (cm)
_WINGSPAN_SIGMA = 15.0  # 臂展差异标准差 (cm)

# 动作类型 -> 球星技术能力映射的权重
_ACTION_TECH_MAP: dict[str, list[str]] = {
    "shoot":   ["scoring", "three_point"],
    "dribble": ["ball_handling", "speed"],
    "pass":    ["passing", "court_vision"],
    "defend":  ["defense", "steal"],
    "layup":   ["finishing", "speed"],
    "dunk":    ["athleticism", "finishing"],
}

# 动作类型 -> 球场能力倾向
_ACTION_COURT_MAP: dict[str, list[str]] = {
    "shoot":   ["half_court", "catch_and_shoot"],
    "dribble": ["transition", "isolation"],
    "pass":    ["half_court", "pick_and_roll"],
    "defend":  ["perimeter_defense", "help_defense"],
    "layup":   ["paint_scoring", "transition"],
    "dunk":    ["paint_scoring", "fast_break"],
}


class ScoutStarMatcher:
    """四维度加权球星对标匹配器。

    使用方法:
        matcher = ScoutStarMatcher(top_k=3)
        results = matcher.match(body, style, keypoints, "shoot", 85.0, star_data)
    """

    def __init__(self, top_k: int = 3) -> None:
        self._top_k = top_k

    def match(
        self,
        body: BodyEstimation,
        style: StyleProfile,
        keypoints: list[Keypoint],
        action_type: str,
        action_score: float,
        star_data: list[dict],
    ) -> list[StarMatchResult]:
        """执行四维度对标，返回 Top-K 匹配球星。

        参数:
            body: 用户身体特征。
            style: 用户球风画像。
            keypoints: 用户关键点。
            action_type: 检测到的动作类型。
            action_score: 动作评分 0-100。
            star_data: 球星基础数据列表（每项为 dict，包含体测/技术/风格字段）。

        返回:
            按综合匹配度降序排列的 Top-K StarMatchResult 列表。
        """
        if not star_data:
            return []

        scored: list[tuple[float, list[DimensionMatch], dict]] = []
        for star in star_data:
            dims = self._match_all_dimensions(
                body, style, action_type, action_score, star,
            )
            overall = sum(d.score * d.weight for d in dims)
            scored.append((overall, dims, star))

        scored.sort(key=lambda t: t[0], reverse=True)
        top = scored[: self._top_k]

        results: list[StarMatchResult] = []
        for rank, (overall, dims, star) in enumerate(top, start=1):
            results.append(StarMatchResult(
                rank=rank,
                star_name=star.get("name", ""),
                star_name_zh=star.get("name_zh", ""),
                position=star.get("position", ""),
                team=star.get("team", ""),
                overall_similarity=overall,
                dimension_matches=tuple(dims),
                avatar_url=star.get("avatar_url", ""),
            ))

        logger.info(
            "球星对标完成: top1=%s (%.1f)",
            results[0].star_name if results else "N/A",
            results[0].overall_similarity if results else 0,
        )
        return results

    def _match_all_dimensions(
        self,
        body: BodyEstimation,
        style: StyleProfile,
        action_type: str,
        action_score: float,
        star: dict,
    ) -> list[DimensionMatch]:
        """计算单个球星的全部维度匹配。"""
        return [
            self._match_body(body, star),
            self._match_tech(action_type, action_score, star),
            self._match_style(style, star),
            self._match_court(action_type, action_score, star),
        ]

    def _match_body(self, body: BodyEstimation, star: dict) -> DimensionMatch:
        """身体天赋匹配。

        使用高斯衰减: score = 100 * exp(-(diff/sigma)^2)
        综合身高(60%)、臂展(25%)、体型(15%)。
        """
        star_height = star.get("height_cm", 198.0)
        star_wingspan = star.get("wingspan_cm", star_height * 1.05)
        star_body_type = star.get("body_type", "athletic")

        h_score = _gaussian(body.est_height_cm, star_height, _HEIGHT_SIGMA)
        w_score = _gaussian(body.est_wingspan_cm, star_wingspan, _WINGSPAN_SIGMA)
        t_score = 80.0 if body.body_type == star_body_type else 40.0

        score = h_score * 0.6 + w_score * 0.25 + t_score * 0.15

        detail = (
            f"身高差{abs(body.est_height_cm - star_height):.0f}cm, "
            f"臂展差{abs(body.est_wingspan_cm - star_wingspan):.0f}cm, "
            f"体型{'匹配' if body.body_type == star_body_type else '不匹配'}"
        )
        return DimensionMatch(
            dimension="body",
            score=score,
            weight=_WEIGHTS["body"],
            details=detail,
        )

    def _match_tech(
        self, action_type: str, action_score: float, star: dict,
    ) -> DimensionMatch:
        """技术动作匹配。

        基于动作评分与球星技术标签的重合度。
        """
        star_tech_tags = set(star.get("tech_tags", []))
        relevant_tags = _ACTION_TECH_MAP.get(action_type, [])

        # 技术标签重合度 (0-1)
        if relevant_tags:
            overlap = sum(1 for t in relevant_tags if t in star_tech_tags)
            tag_score = (overlap / len(relevant_tags)) * 60
        else:
            tag_score = 30.0

        # 动作质量加成 (0-40)
        quality_score = (action_score / 100.0) * 40

        score = min(100.0, tag_score + quality_score)
        matched = [t for t in relevant_tags if t in star_tech_tags]
        detail = f"动作={action_type} 评分={action_score:.0f} 技术匹配={matched}"

        return DimensionMatch(
            dimension="tech",
            score=score,
            weight=_WEIGHTS["tech"],
            details=detail,
        )

    def _match_style(self, style: StyleProfile, star: dict) -> DimensionMatch:
        """球风风格匹配。标签向量余弦相似度。"""
        user_vec = self._style_to_vector(list(style.style_tags))
        star_tags = star.get("style_tags", [])
        star_vec = self._style_to_vector(star_tags)

        cos_sim = _cosine_similarity(user_vec, star_vec)
        score = cos_sim * 100

        common = set(style.style_tags) & set(star_tags)
        detail = f"共同标签={list(common)}, 余弦={cos_sim:.2f}"

        return DimensionMatch(
            dimension="style",
            score=score,
            weight=_WEIGHTS["style"],
            details=detail,
        )

    def _match_court(
        self, action_type: str, action_score: float, star: dict,
    ) -> DimensionMatch:
        """球场能力匹配。根据动作类型推断能力倾向。"""
        star_court = set(star.get("court_abilities", []))
        relevant = _ACTION_COURT_MAP.get(action_type, [])

        if relevant:
            overlap = sum(1 for a in relevant if a in star_court)
            base = (overlap / len(relevant)) * 70
        else:
            base = 35.0

        quality = (action_score / 100.0) * 30
        score = min(100.0, base + quality)
        matched = [a for a in relevant if a in star_court]
        detail = f"能力匹配={matched}"

        return DimensionMatch(
            dimension="court",
            score=score,
            weight=_WEIGHTS["court"],
            details=detail,
        )

    def _style_to_vector(self, tags: list[str]) -> list[float]:
        """将球风标签转为固定维度向量 (长度 = 8)。"""
        return [1.0 if dim in tags else 0.0 for dim in STYLE_DIMENSIONS]


# ---------- 数学工具函数 ----------

def _gaussian(value: float, target: float, sigma: float) -> float:
    """高斯衰减: 100 * exp(-(diff/sigma)^2)。"""
    diff = value - target
    return 100.0 * math.exp(-(diff / sigma) ** 2)


def _cosine_similarity(vec_a: list[float], vec_b: list[float]) -> float:
    """计算余弦相似度，返回 [0, 1]。

    两个零向量返回 0。
    """
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    mag_a = math.sqrt(sum(a * a for a in vec_a))
    mag_b = math.sqrt(sum(b * b for b in vec_b))
    if mag_a < 1e-8 or mag_b < 1e-8:
        return 0.0
    return max(0.0, dot / (mag_a * mag_b))
