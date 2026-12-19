"""归一化坐标 (hip_x, hip_y) → 10 个区域映射。

与后端 ZONE_COORD_MAP 对齐，坐标系：x∈[0,1] 左→右，y∈[0,1] 上→下。
球场视角：y 大 = 靠近篮筐，y 小 = 远离篮筐。
"""

from __future__ import annotations

# (zone_code, (x_min, x_max), (y_min, y_max))
# 按覆盖范围从大到小排列，避免重叠时误匹配
ZONE_RULES: list[tuple[str, tuple[float, float], tuple[float, float]]] = [
    ("paint", (0.35, 0.65), (0.75, 1.00)),
    ("left_corner", (0.00, 0.20), (0.80, 1.00)),
    ("right_corner", (0.80, 1.00), (0.80, 1.00)),
    ("left_elbow", (0.20, 0.40), (0.55, 0.75)),
    ("right_elbow", (0.60, 0.80), (0.55, 0.75)),
    ("top_key", (0.35, 0.65), (0.45, 0.65)),
    ("mid_left", (0.15, 0.35), (0.40, 0.65)),
    ("mid_right", (0.65, 0.85), (0.40, 0.65)),
    ("left_wing", (0.00, 0.25), (0.25, 0.50)),
    ("right_wing", (0.75, 1.00), (0.25, 0.50)),
]


def map_to_zone(hip_x: float, hip_y: float) -> str:
    """将归一化 (hip_x, hip_y) 映射到 zone_code。"""
    for zone_code, (x_min, x_max), (y_min, y_max) in ZONE_RULES:
        if x_min <= hip_x <= x_max and y_min <= hip_y <= y_max:
            return zone_code
    #  fallback: 按距离最近的区域中心
    return _nearest_zone(hip_x, hip_y)


# 区域中心（与 Java ZONE_COORD_MAP 一致）
_ZONE_CENTERS: dict[str, tuple[float, float]] = {
    "paint": (0.50, 0.85),
    "mid_left": (0.30, 0.55),
    "mid_right": (0.70, 0.55),
    "left_elbow": (0.35, 0.65),
    "right_elbow": (0.65, 0.65),
    "top_key": (0.50, 0.55),
    "left_corner": (0.10, 0.90),
    "right_corner": (0.90, 0.90),
    "left_wing": (0.20, 0.40),
    "right_wing": (0.80, 0.40),
}


def _nearest_zone(hip_x: float, hip_y: float) -> str:
    """按欧氏距离找最近的区域中心。"""
    best_zone = "top_key"
    best_dist = float("inf")
    for zone, (cx, cy) in _ZONE_CENTERS.items():
        d = (hip_x - cx) ** 2 + (hip_y - cy) ** 2
        if d < best_dist:
            best_dist = d
            best_zone = zone
    return best_zone
