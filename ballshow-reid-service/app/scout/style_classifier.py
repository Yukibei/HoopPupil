"""球风标签分类器 —— 基于规则和权重计算各风格维度得分。

8 种球风维度:
    shooter:   射手型（投篮动作质量、出手高度）
    slasher:   突破型（突破力度、速度感）
    playmaker: 组织型（传球姿势、视野）
    defender:  防守型（防守站位、横移姿态）
    athletic:  运动型（弹跳、爆发力指标）
    post:      低位型（背身姿势、力量感）
    finisher:  终结型（上篮/扣篮动作质量）
    allround:  全能型（各维度均衡）

时间复杂度: O(K), K=17 关键点数
空间复杂度: O(1)
"""

from __future__ import annotations

import math
import logging

from app.pose.schemas import Keypoint
from app.scout.schemas import StyleProfile

logger = logging.getLogger(__name__)

# 全部风格维度
STYLE_DIMENSIONS: tuple[str, ...] = (
    "shooter", "slasher", "playmaker", "defender",
    "athletic", "post", "finisher", "allround",
)

# 动作类型 -> 相关风格维度的加成映射
_ACTION_STYLE_BOOST: dict[str, dict[str, float]] = {
    "shoot":   {"shooter": 30, "allround": 5},
    "dribble": {"slasher": 25, "playmaker": 10, "allround": 5},
    "pass":    {"playmaker": 30, "allround": 10},
    "defend":  {"defender": 30, "allround": 5},
    "layup":   {"finisher": 25, "slasher": 15, "athletic": 10},
    "dunk":    {"athletic": 30, "finisher": 20},
}

# 低置信度阈值
_MIN_CONF = 0.15


def _safe_angle(a: Keypoint, b: Keypoint, c: Keypoint) -> float:
    """计算 a-b-c 三点角度（度），b 为顶点。任一点置信度不足返回 -1。"""
    if a.confidence < _MIN_CONF or b.confidence < _MIN_CONF or c.confidence < _MIN_CONF:
        return -1.0
    v1x, v1y = a.x - b.x, a.y - b.y
    v2x, v2y = c.x - b.x, c.y - b.y
    dot = v1x * v2x + v1y * v2y
    m1 = math.sqrt(v1x ** 2 + v1y ** 2)
    m2 = math.sqrt(v2x ** 2 + v2y ** 2)
    if m1 < 1e-8 or m2 < 1e-8:
        return -1.0
    cos_val = max(-1.0, min(1.0, dot / (m1 * m2)))
    return math.degrees(math.acos(cos_val))


class StyleClassifier:
    """分析球员动作特征，分类球风风格。

    使用方法:
        classifier = StyleClassifier()
        profile = classifier.classify(keypoints, "shoot", 85.0)
    """

    def classify(
        self,
        keypoints: list[Keypoint],
        action_type: str,
        action_score: float,
    ) -> StyleProfile:
        """分析球风。

        参数:
            keypoints: 17 个标准关键点。
            action_type: 检测到的动作类型。
            action_score: 动作评分 0-100。

        返回:
            StyleProfile 包含主要球风、标签列表和各维度得分。
        """
        scores = self._compute_style_scores(keypoints, action_type, action_score)
        tags = self._extract_style_tags(scores)
        primary = self._determine_primary_style(scores)

        profile = StyleProfile(
            primary_style=primary,
            style_tags=tuple(tags),
            style_scores=scores,
        )
        logger.debug("球风分类: primary=%s tags=%s", primary, tags)
        return profile

    def _compute_style_scores(
        self,
        keypoints: list[Keypoint],
        action_type: str,
        action_score: float,
    ) -> dict[str, float]:
        """计算各风格维度得分 0-100。

        得分来源:
          1. 关键点几何特征的基础分
          2. 动作类型带来的风格加成
          3. 动作评分的加权
        """
        kp = {k.name: k for k in keypoints}
        scores: dict[str, float] = {dim: 0.0 for dim in STYLE_DIMENSIONS}

        # --- 基础几何特征 ---
        scores["shooter"] += self._geo_shooter(kp)
        scores["slasher"] += self._geo_slasher(kp)
        scores["playmaker"] += self._geo_playmaker(kp)
        scores["defender"] += self._geo_defender(kp)
        scores["athletic"] += self._geo_athletic(kp)
        scores["post"] += self._geo_post(kp)
        scores["finisher"] += self._geo_finisher(kp)

        # --- 动作类型加成 ---
        boost_map = _ACTION_STYLE_BOOST.get(action_type, {})
        quality_factor = action_score / 100.0  # 动作质量越高，加成越大
        for dim, boost in boost_map.items():
            scores[dim] += boost * quality_factor

        # --- 全能维度: 其他维度均衡度 ---
        non_all = [scores[d] for d in STYLE_DIMENSIONS if d != "allround"]
        if non_all:
            avg = sum(non_all) / len(non_all)
            std = math.sqrt(sum((v - avg) ** 2 for v in non_all) / len(non_all))
            # 标准差越小越全能，映射为 0-40 分
            uniformity = max(0.0, 40.0 - std * 2)
            scores["allround"] += uniformity

        # 裁剪到 [0, 100]
        return {dim: max(0.0, min(100.0, s)) for dim, s in scores.items()}

    def _extract_style_tags(self, scores: dict[str, float]) -> list[str]:
        """提取球风标签（得分 > 60 的维度）。"""
        tags = [dim for dim in STYLE_DIMENSIONS if scores.get(dim, 0) > 60]
        if not tags:
            # 至少返回得分最高的维度
            best = max(scores, key=lambda d: scores[d])
            tags = [best]
        return tags

    def _determine_primary_style(self, scores: dict[str, float]) -> str:
        """确定主要球风（得分最高的维度）。"""
        return max(scores, key=lambda d: scores[d])

    # ---------- 几何特征打分函数（返回 0-40 分基础分） ----------

    def _geo_shooter(self, kp: dict[str, Keypoint]) -> float:
        """射手: 手腕高于肩 + 肘部弯曲。"""
        score = 0.0
        r_s, r_e, r_w = kp.get("right_shoulder"), kp.get("right_elbow"), kp.get("right_wrist")
        if r_s and r_e and r_w:
            angle = _safe_angle(r_s, r_e, r_w)
            if 0 < angle < 120:
                score += 20
            if r_w.confidence > _MIN_CONF and r_s.confidence > _MIN_CONF:
                if r_w.y < r_s.y:
                    score += 20
        return score

    def _geo_slasher(self, kp: dict[str, Keypoint]) -> float:
        """突破: 身体前倾 + 单手持球在体侧。"""
        score = 0.0
        ls, rs = kp.get("left_shoulder"), kp.get("right_shoulder")
        lh, rh = kp.get("left_hip"), kp.get("right_hip")
        if ls and rs and lh and rh:
            s_mid_y = (ls.y + rs.y) / 2
            h_mid_y = (lh.y + rh.y) / 2
            lean = h_mid_y - s_mid_y
            if 0 < lean < 0.15:
                score += 20
        # 双手不对称
        lw, rw = kp.get("left_wrist"), kp.get("right_wrist")
        if lw and rw and lw.confidence > _MIN_CONF and rw.confidence > _MIN_CONF:
            y_diff = abs(lw.y - rw.y)
            if y_diff > 0.1:
                score += 20
        return score

    def _geo_playmaker(self, kp: dict[str, Keypoint]) -> float:
        """组织: 双手在胸前 + 肘部展开。"""
        score = 0.0
        lw, rw = kp.get("left_wrist"), kp.get("right_wrist")
        ls, rs = kp.get("left_shoulder"), kp.get("right_shoulder")
        lh, rh = kp.get("left_hip"), kp.get("right_hip")
        if all(p and p.confidence > _MIN_CONF for p in [lw, rw, ls, rs, lh, rh]):
            assert lw and rw and ls and rs and lh and rh
            chest_y = ((ls.y + rs.y) / 2 + (lh.y + rh.y) / 2) / 2
            both_near = abs(lw.y - chest_y) < 0.12 and abs(rw.y - chest_y) < 0.12
            if both_near:
                score += 25
            if abs(lw.x - rw.x) < 0.15:
                score += 15
        return score

    def _geo_defender(self, kp: dict[str, Keypoint]) -> float:
        """防守: 低重心 + 双手展开。"""
        score = 0.0
        lw, rw = kp.get("left_wrist"), kp.get("right_wrist")
        if lw and rw and lw.confidence > _MIN_CONF and rw.confidence > _MIN_CONF:
            spread = abs(lw.x - rw.x)
            if spread > 0.3:
                score += 20
        rh_, rk, ra = kp.get("right_hip"), kp.get("right_knee"), kp.get("right_ankle")
        if rh_ and rk and ra:
            angle = _safe_angle(rh_, rk, ra)
            if 0 < angle < 160:
                score += 20
        return score

    def _geo_athletic(self, kp: dict[str, Keypoint]) -> float:
        """运动型: 身体充分伸展 + 肢体张开。"""
        score = 0.0
        rs, rh_, rk = kp.get("right_shoulder"), kp.get("right_hip"), kp.get("right_knee")
        if rs and rh_ and rk:
            angle = _safe_angle(rs, rh_, rk)
            if angle > 160:
                score += 20
        nose = kp.get("nose")
        rw = kp.get("right_wrist")
        if nose and rw and rw.confidence > _MIN_CONF and nose.confidence > _MIN_CONF:
            if rw.y < nose.y:
                score += 20
        return score

    def _geo_post(self, kp: dict[str, Keypoint]) -> float:
        """低位: 宽站位 + 低重心背身。"""
        score = 0.0
        la, ra = kp.get("left_ankle"), kp.get("right_ankle")
        if la and ra and la.confidence > _MIN_CONF and ra.confidence > _MIN_CONF:
            stance = abs(la.x - ra.x)
            if stance > 0.2:
                score += 20
        ls, rs = kp.get("left_shoulder"), kp.get("right_shoulder")
        if ls and rs:
            width = abs(ls.x - rs.x)
            if width > 0.18:
                score += 20
        return score

    def _geo_finisher(self, kp: dict[str, Keypoint]) -> float:
        """终结: 单手高举 + 单腿抬起。"""
        score = 0.0
        lw, rw = kp.get("left_wrist"), kp.get("right_wrist")
        ls, rs = kp.get("left_shoulder"), kp.get("right_shoulder")
        if lw and rw and ls and rs:
            l_up = lw.y < ls.y if lw.confidence > _MIN_CONF else False
            r_up = rw.y < rs.y if rw.confidence > _MIN_CONF else False
            if l_up or r_up:
                score += 20
        lk, rk = kp.get("left_knee"), kp.get("right_knee")
        if lk and rk and lk.confidence > _MIN_CONF and rk.confidence > _MIN_CONF:
            if abs(lk.y - rk.y) > 0.08:
                score += 20
        return score
