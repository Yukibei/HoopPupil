"""球探模块强类型定义。

所有模块间传递的数据结构统一在此定义，避免裸 dict 传递。
"""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class BodyEstimation:
    """身体特征估算结果。

    属性:
        est_height_cm: 估算身高(cm)
        est_wingspan_cm: 估算臂展(cm)
        body_type: 体型分类 slim/athletic/muscular/heavy
        head_body_ratio: 头身比（身高/头长）
        arm_span_ratio: 臂展身高比（臂展/身高）
    """

    est_height_cm: float
    est_wingspan_cm: float
    body_type: str
    head_body_ratio: float
    arm_span_ratio: float

    def to_dict(self) -> dict[str, object]:
        return {
            "est_height_cm": round(self.est_height_cm, 1),
            "est_wingspan_cm": round(self.est_wingspan_cm, 1),
            "body_type": self.body_type,
            "head_body_ratio": round(self.head_body_ratio, 2),
            "arm_span_ratio": round(self.arm_span_ratio, 2),
        }


@dataclass(frozen=True)
class StyleProfile:
    """球风分析结果。

    属性:
        primary_style: 主要球风标识
        style_tags: 球风标签列表（得分 > 60 的维度）
        style_scores: 各风格维度得分 0-100
    """

    primary_style: str
    style_tags: tuple[str, ...]
    style_scores: dict[str, float]

    def to_dict(self) -> dict[str, object]:
        return {
            "primary_style": self.primary_style,
            "style_tags": list(self.style_tags),
            "style_scores": {k: round(v, 1) for k, v in self.style_scores.items()},
        }


@dataclass(frozen=True)
class DimensionMatch:
    """单维度匹配明细。

    属性:
        dimension: 维度标识 body/tech/style/court
        score: 维度得分 0-100
        weight: 该维度权重
        details: 匹配细节描述
    """

    dimension: str
    score: float
    weight: float
    details: str

    def to_dict(self) -> dict[str, object]:
        return {
            "dimension": self.dimension,
            "score": round(self.score, 1),
            "weight": self.weight,
            "details": self.details,
        }


@dataclass(frozen=True)
class StarMatchResult:
    """单个球星匹配结果。

    属性:
        rank: 排名
        star_name: 球星英文名
        star_name_zh: 球星中文名
        position: 位置
        team: 球队
        overall_similarity: 综合匹配度 0-100
        dimension_matches: 各维度匹配明细列表
    """

    rank: int
    star_name: str
    star_name_zh: str
    position: str
    team: str
    overall_similarity: float
    dimension_matches: tuple[DimensionMatch, ...]
    avatar_url: str = ""

    def to_dict(self) -> dict[str, object]:
        return {
            "rank": self.rank,
            "star_name": self.star_name,
            "star_name_zh": self.star_name_zh,
            "position": self.position,
            "team": self.team,
            "overall_similarity": round(self.overall_similarity, 1),
            "dimension_matches": [dm.to_dict() for dm in self.dimension_matches],
            "avatar_url": self.avatar_url,
        }


@dataclass
class ScoutResult:
    """球探分析总结果。

    属性:
        body_estimation: 身体特征估算
        style_profile: 球风分析
        body_score / tech_score / style_score / court_score: 四维度评分
        final_score: 加权总分 body*0.4 + tech*0.3 + style*0.2 + court*0.1
        top_stars: 对标球星排名列表
        llm_evaluation: LLM 生成的球探评价文本
        llm_model: 使用的 LLM 模型名称
    """

    body_estimation: BodyEstimation
    style_profile: StyleProfile
    body_score: float
    tech_score: float
    style_score: float
    court_score: float
    final_score: float
    top_stars: list[StarMatchResult]
    llm_evaluation: str
    llm_model: str

    def to_dict(self) -> dict[str, object]:
        return {
            "body_estimation": self.body_estimation.to_dict(),
            "style_profile": self.style_profile.to_dict(),
            "body_score": round(self.body_score, 1),
            "tech_score": round(self.tech_score, 1),
            "style_score": round(self.style_score, 1),
            "court_score": round(self.court_score, 1),
            "final_score": round(self.final_score, 1),
            "top_stars": [s.to_dict() for s in self.top_stars],
            "llm_evaluation": self.llm_evaluation,
            "llm_model": self.llm_model,
        }
