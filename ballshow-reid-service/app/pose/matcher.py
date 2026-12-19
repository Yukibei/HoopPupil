"""StarMatcher —— 基于 OKS 的用户姿态与球星动作相似度匹配。

职责：使用 Object Keypoint Similarity (OKS) 算法计算用户关键点
     与球星模板之间的相似度，返回 Top-N 匹配结果。

OKS 公式:
    OKS = sum(exp(-d^2 / (2 * s^2 * k^2)) * delta(v>0)) / sum(delta(v>0))
    其中:
        d = 两个关键点之间的欧氏距离
        s = 目标尺度（使用目标边界框面积的平方根近似）
        k = 各关键点的标准差常数（来自 COCO 标准）
        v = 关键点可见性（confidence > 0 视为可见）

时间复杂度：O(T * K)，T 为模板数量，K = 17
空间复杂度：O(T)
"""

from __future__ import annotations

import math
import logging
from collections import OrderedDict

from app.pose.schemas import (
    Keypoint,
    MatchItem,
    StarTemplate,
    OKS_SIGMAS,
)

logger = logging.getLogger(__name__)

# 置信度低于此阈值的关键点不参与 OKS 计算
_VISIBILITY_THRESHOLD = 0.1

# 默认目标尺度（归一化坐标下，假设人体占图片约 60% 面积）
_DEFAULT_SCALE = 0.6
_MIN_ALIGN_SPAN = 1e-3


class StarMatcher:
    """基于 OKS 相似度的球星动作匹配器。"""

    def __init__(self, top_k: int = 3) -> None:
        """初始化匹配器。

        参数:
            top_k: 返回的最大匹配数量。
        """
        self._top_k = top_k

    def match(
        self,
        user_keypoints: list[Keypoint],
        templates: list[StarTemplate],
        action_type: str | None = None,
    ) -> list[MatchItem]:
        """将用户关键点与球星模板进行匹配。

        参数:
            user_keypoints: 用户的 17 个标准关键点。
            templates: 候选球星模板列表。
            action_type: 可选，仅匹配指定动作类型。

        返回:
            按相似度降序排列的 Top-K 匹配结果。
        """
        if action_type:
            candidates = [t for t in templates if t.action_type == action_type]
        else:
            candidates = templates

        if not candidates:
            logger.debug("无匹配候选模板 (action_type=%s)", action_type)
            return []

        candidates = self._dedupe_templates(candidates)

        # 计算用户关键点的目标尺度
        aligned_user_keypoints = self._align_keypoints(user_keypoints)
        scale = self._compute_scale(aligned_user_keypoints)

        results: list[tuple[float, StarTemplate]] = []
        for template in candidates:
            aligned_template_keypoints = self._align_keypoints(template.keypoints)
            oks = self._compute_oks(
                aligned_user_keypoints,
                aligned_template_keypoints,
                scale,
            )
            results.append((oks, template))

        # 按 OKS 降序排序
        results.sort(key=lambda x: x[0], reverse=True)

        # 取 Top-K
        top_results = results[: self._top_k]

        return [
            MatchItem(
                rank=i + 1,
                star_name=template.star_name,
                similarity=oks,
                template_img=template.template_img,
                star_keypoints=template.keypoints,
            )
            for i, (oks, template) in enumerate(top_results)
        ]

    @staticmethod
    def _dedupe_templates(templates: list[StarTemplate]) -> list[StarTemplate]:
        deduped: OrderedDict[tuple[object, ...], StarTemplate] = OrderedDict()
        for template in templates:
            signature = (
                template.action_type,
                tuple(
                    (kp.name, round(kp.x, 6), round(kp.y, 6), round(kp.confidence, 6))
                    for kp in template.keypoints
                ),
            )
            deduped.setdefault(signature, template)
        return list(deduped.values())

    def _compute_oks(
        self,
        user_kps: list[Keypoint],
        template_kps: list[Keypoint],
        scale: float,
    ) -> float:
        """计算两组关键点之间的 OKS 值。

        参数:
            user_kps: 用户关键点（17 个）。
            template_kps: 模板关键点（17 个）。
            scale: 目标尺度。

        返回:
            OKS 值，范围 [0, 1]。
        """
        if len(user_kps) != len(template_kps):
            logger.warning(
                "关键点数量不匹配: user=%d, template=%d",
                len(user_kps),
                len(template_kps),
            )
            return 0.0

        numerator = 0.0
        denominator = 0

        for i, (u_kp, t_kp) in enumerate(zip(user_kps, template_kps)):
            # 跳过不可见的关键点
            if u_kp.confidence < _VISIBILITY_THRESHOLD:
                continue
            if t_kp.confidence < _VISIBILITY_THRESHOLD:
                continue

            denominator += 1
            d_sq = (u_kp.x - t_kp.x) ** 2 + (u_kp.y - t_kp.y) ** 2
            sigma = OKS_SIGMAS[i] if i < len(OKS_SIGMAS) else 0.079
            exponent = -d_sq / (2.0 * scale ** 2 * sigma ** 2)
            numerator += math.exp(exponent)

        if denominator == 0:
            return 0.0

        return numerator / denominator

    @staticmethod
    def _align_keypoints(keypoints: list[Keypoint]) -> list[Keypoint]:
        visible = [kp for kp in keypoints if kp.confidence >= _VISIBILITY_THRESHOLD]
        if len(visible) < 2:
            return keypoints

        xs = [kp.x for kp in visible]
        ys = [kp.y for kp in visible]
        min_x, max_x = min(xs), max(xs)
        min_y, max_y = min(ys), max(ys)
        center_x = (min_x + max_x) / 2.0
        center_y = (min_y + max_y) / 2.0
        span = max(max_x - min_x, max_y - min_y, _MIN_ALIGN_SPAN)

        return [
            Keypoint(
                name=kp.name,
                x=((kp.x - center_x) / span) + 0.5,
                y=((kp.y - center_y) / span) + 0.5,
                confidence=kp.confidence,
            )
            for kp in keypoints
        ]

    @staticmethod
    def _compute_scale(keypoints: list[Keypoint]) -> float:
        """根据关键点的包围盒估算目标尺度。

        使用可见关键点的 bounding box 面积的平方根作为尺度。
        """
        visible = [kp for kp in keypoints if kp.confidence >= _VISIBILITY_THRESHOLD]
        if len(visible) < 2:
            return _DEFAULT_SCALE

        xs = [kp.x for kp in visible]
        ys = [kp.y for kp in visible]
        width = max(xs) - min(xs)
        height = max(ys) - min(ys)
        area = max(width * height, 0.01)  # 防止面积为零
        return math.sqrt(area)
