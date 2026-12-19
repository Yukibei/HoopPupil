"""feature_vector —— 将 17 点关键点转换为可比对的特征向量。

目标：
- 用于模板入库（embedding_vector）与后续匹配算法迭代。
- 与具体模型解耦：输入仅依赖标准 17 点 (x,y,confidence)。
"""

from __future__ import annotations

from dataclasses import dataclass

import math

from app.pose.schemas import Keypoint


@dataclass(frozen=True)
class PoseEmbedding:
    vector: list[float]


def build_embedding(keypoints: list[Keypoint]) -> PoseEmbedding:
    """将关键点转为归一化向量（默认 34 维：17*(x,y)）。

归一化策略（尽量对尺度/平移不敏感）：
- 以左右髋的中点作为原点
- 使用左右肩到左右髋的平均距离作为尺度（兜底为 1）
"""
    kp = {k.name: k for k in keypoints}

    lh = kp.get("left_hip")
    rh = kp.get("right_hip")
    ls = kp.get("left_shoulder")
    rs = kp.get("right_shoulder")

    if lh and rh:
        origin_x = (lh.x + rh.x) / 2.0
        origin_y = (lh.y + rh.y) / 2.0
    else:
        origin_x = 0.0
        origin_y = 0.0

    def _dist(ax: float, ay: float, bx: float, by: float) -> float:
        return math.sqrt((ax - bx) ** 2 + (ay - by) ** 2)

    scale = 1.0
    if lh and rh and ls and rs:
        d1 = _dist(ls.x, ls.y, lh.x, lh.y)
        d2 = _dist(rs.x, rs.y, rh.x, rh.y)
        s = (d1 + d2) / 2.0
        if s > 1e-6:
            scale = s

    vec: list[float] = []
    for k in keypoints:
        vec.append((k.x - origin_x) / scale)
        vec.append((k.y - origin_y) / scale)

    return PoseEmbedding(vector=[round(v, 6) for v in vec])

