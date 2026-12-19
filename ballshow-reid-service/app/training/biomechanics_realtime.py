"""训练实时生物力学指标提取。

从 MediaPipe 2D 关键点中快速计算篮球相关的关节角度和投篮力学指标。
设计为每帧调用，延迟 < 1ms（纯数学运算，无推理）。

时间复杂度: O(J)，J 为关键点数量（通常 33）
空间复杂度: O(1)，仅输出固定大小的 dataclass
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Optional

# 置信度阈值 / 关节标准范围
_MIN_CONF = 0.3
_ELBOW_MIN, _ELBOW_MAX = 80.0, 110.0  # 肘关节标准范围
_KNEE_MIN, _KNEE_MAX = 140.0, 170.0   # 膝关节标准范围


@dataclass
class RealtimeBiomechanics:
    """单帧生物力学指标快照。角度单位度，比率归一化 0-1。"""

    left_elbow_angle: Optional[float] = None
    right_elbow_angle: Optional[float] = None
    left_knee_angle: Optional[float] = None
    right_knee_angle: Optional[float] = None
    left_shoulder_angle: Optional[float] = None
    right_shoulder_angle: Optional[float] = None
    release_height: Optional[float] = None     # 出手高度 (0-1, 相对身高)
    arm_extension: Optional[float] = None      # 手臂伸展度 (0-1)
    knee_bend_depth: Optional[float] = None    # 膝盖弯曲深度 (0=直立 1=深蹲)
    trunk_lean: Optional[float] = None         # 躯干前倾角 (度, 0=直立)
    shooting_side: Optional[str] = None        # "left" / "right"
    elbow_status: Optional[str] = None         # "good" / "too_wide" / "too_narrow"
    knee_status: Optional[str] = None          # "good" / "too_straight" / "too_deep"

    def to_dict(self) -> dict:
        """转为可 JSON 序列化的 dict，跳过 None 值以节省带宽。"""
        return {k: v for k, v in self.__dict__.items() if v is not None}


def compute_angle(a: tuple, b: tuple, c: tuple) -> float:
    """计算三点角度（b 为顶点），返回度数 [0, 180]。点重合时返回 0.0。"""
    v1x, v1y = a[0] - b[0], a[1] - b[1]
    v2x, v2y = c[0] - b[0], c[1] - b[1]
    dot = v1x * v2x + v1y * v2y
    mag1 = math.sqrt(v1x * v1x + v1y * v1y)
    mag2 = math.sqrt(v2x * v2x + v2y * v2y)
    if mag1 < 1e-8 or mag2 < 1e-8:
        return 0.0
    cos_val = max(-1.0, min(1.0, dot / (mag1 * mag2)))
    return math.degrees(math.acos(cos_val))


def _dist(p1: tuple, p2: tuple) -> float:
    """两点欧氏距离。"""
    dx, dy = p1[0] - p2[0], p1[1] - p2[1]
    return math.sqrt(dx * dx + dy * dy)


def _safe_angle(kp: dict, a: str, b: str, c: str) -> Optional[float]:
    """安全计算三点角度，任一点缺失返回 None。"""
    pa, pb, pc = kp.get(a), kp.get(b), kp.get(c)
    if pa is None or pb is None or pc is None:
        return None
    return round(compute_angle(pa, pb, pc), 1)


def extract_realtime_biomechanics(
    keypoints: list[dict],
    shooting_side: str = "",
) -> RealtimeBiomechanics:
    """从关键点列表提取实时生物力学指标。

    Args:
        keypoints: [{"name": str, "x": float, "y": float, "confidence": float}, ...]
        shooting_side: 已锁定的出手侧 ("left"/"right"/""=自动检测)

    Returns:
        RealtimeBiomechanics 单帧快照

    时间复杂度: O(J)  空间复杂度: O(J) 映射 + O(1) 输出
    """
    r = RealtimeBiomechanics()

    # 1. 构建 name -> (x, y, conf) 映射
    m: dict[str, tuple[float, float, float]] = {}
    for kp in keypoints:
        name = kp.get("name", "")
        conf = float(kp.get("confidence", 0.0))
        if conf < _MIN_CONF or not name:
            continue
        m[name] = (float(kp.get("x", 0.0)), float(kp.get("y", 0.0)), conf)

    # 2. 六个关节角度
    r.left_elbow_angle = _safe_angle(m, "left_shoulder", "left_elbow", "left_wrist")
    r.right_elbow_angle = _safe_angle(m, "right_shoulder", "right_elbow", "right_wrist")
    r.left_knee_angle = _safe_angle(m, "left_hip", "left_knee", "left_ankle")
    r.right_knee_angle = _safe_angle(m, "right_hip", "right_knee", "right_ankle")
    r.left_shoulder_angle = _safe_angle(m, "left_elbow", "left_shoulder", "left_hip")
    r.right_shoulder_angle = _safe_angle(m, "right_elbow", "right_shoulder", "right_hip")

    # 3. 出手侧
    side = _detect_side(m, shooting_side)
    r.shooting_side = side

    # 4. 投篮力学
    r.release_height = _release_height(m, side)
    r.arm_extension = _arm_extension(m, side)
    r.knee_bend_depth = _knee_bend(m, side)
    r.trunk_lean = _trunk_lean(m)

    # 5. 标准对比
    r.elbow_status = _eval_elbow(r, side)
    r.knee_status = _eval_knee(r, side)

    return r


# ---- 内部辅助 ----

def _detect_side(m: dict, locked: str) -> Optional[str]:
    """检测出手侧。已锁定直接返回，否则取手腕较高的一侧。"""
    if locked in ("left", "right"):
        return locked
    lw, rw = m.get("left_wrist"), m.get("right_wrist")
    if lw is None and rw is None:
        return None
    if lw is None:
        return "right"
    if rw is None:
        return "left"
    return "left" if lw[1] < rw[1] else "right"


def _release_height(m: dict, side: Optional[str]) -> Optional[float]:
    """出手高度: 1 - (wrist.y - nose.y) / (hip_center.y - nose.y)。"""
    if side is None:
        return None
    w, n, lh, rh = m.get(f"{side}_wrist"), m.get("nose"), m.get("left_hip"), m.get("right_hip")
    if w is None or n is None or lh is None or rh is None:
        return None
    body_h = (lh[1] + rh[1]) / 2 - n[1]
    if abs(body_h) < 1e-6:
        return None
    raw = 1.0 - (w[1] - n[1]) / body_h
    return round(max(0.0, min(1.0, raw)), 3)


def _arm_extension(m: dict, side: Optional[str]) -> Optional[float]:
    """手臂伸展度: 肩腕直线距 / (肩肘距 + 肘腕距)。1=完全伸直。"""
    if side is None:
        return None
    s, e, w = m.get(f"{side}_shoulder"), m.get(f"{side}_elbow"), m.get(f"{side}_wrist")
    if s is None or e is None or w is None:
        return None
    seg = _dist(s, e) + _dist(e, w)
    if seg < 1e-6:
        return None
    return round(max(0.0, min(1.0, _dist(s, w) / seg)), 3)


def _knee_bend(m: dict, side: Optional[str]) -> Optional[float]:
    """膝盖弯曲深度: 1 - (knee_angle / 180)。0=直立 1=深蹲。"""
    s = side or "right"
    h, k, a = m.get(f"{s}_hip"), m.get(f"{s}_knee"), m.get(f"{s}_ankle")
    if h is None or k is None or a is None:
        return None
    angle = compute_angle(h, k, a)
    return round(max(0.0, min(1.0, 1.0 - angle / 180.0)), 3)


def _trunk_lean(m: dict) -> Optional[float]:
    """躯干前倾角: 肩中心-髋中心连线与垂直线的夹角(度)。0=直立。"""
    ls, rs, lh, rh = m.get("left_shoulder"), m.get("right_shoulder"), m.get("left_hip"), m.get("right_hip")
    if ls is None or rs is None or lh is None or rh is None:
        return None
    dx = (ls[0] + rs[0]) / 2 - (lh[0] + rh[0]) / 2
    dy = (ls[1] + rs[1]) / 2 - (lh[1] + rh[1]) / 2
    trunk_len = math.sqrt(dx * dx + dy * dy)
    if trunk_len < 1e-6:
        return None
    cos_val = max(-1.0, min(1.0, abs(dy) / trunk_len))
    return round(math.degrees(math.acos(cos_val)), 1)


def _eval_elbow(bio: RealtimeBiomechanics, side: Optional[str]) -> Optional[str]:
    """评估出手侧肘关节状态。"""
    if side is None:
        return None
    angle = bio.right_elbow_angle if side == "right" else bio.left_elbow_angle
    if angle is None:
        return None
    if angle < _ELBOW_MIN:
        return "too_narrow"
    return "too_wide" if angle > _ELBOW_MAX else "good"


def _eval_knee(bio: RealtimeBiomechanics, side: Optional[str]) -> Optional[str]:
    """评估出手侧膝关节状态。"""
    s = side or "right"
    angle = bio.right_knee_angle if s == "right" else bio.left_knee_angle
    if angle is None:
        return None
    if angle < _KNEE_MIN:
        return "too_deep"
    return "too_straight" if angle > _KNEE_MAX else "good"
