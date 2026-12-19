"""姿态评估指标 — 借鉴 motion-tracker 项目的角度计算框架.

计算6项关键姿态指标，给出量化评分和改进建议。
用于 /pose/analyze/enhanced 端点的增强返回。
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

from app.pose.schemas import Keypoint3D


@dataclass(frozen=True)
class PostureMetric:
    """单项姿态指标。"""
    name: str           # 指标名
    label: str          # 中文标签
    value: float        # 测量值（角度/距离）
    score: float        # 0-100 评分
    level: str          # 优秀/良好/一般/需改进
    reference: str      # 参考标准描述
    suggestion: str     # 改进建议


@dataclass
class PostureReport:
    """姿态评估报告。"""
    overall_score: float = 0.0
    metrics: list[PostureMetric] = field(default_factory=list)


def _angle_3d(a: Keypoint3D, b: Keypoint3D, c: Keypoint3D) -> float:
    """三点计算关节角度（度），b 为顶点。"""
    ba = (a.x - b.x, a.y - b.y, a.z - b.z)
    bc = (c.x - b.x, c.y - b.y, c.z - b.z)
    dot = ba[0] * bc[0] + ba[1] * bc[1] + ba[2] * bc[2]
    mag_ba = math.sqrt(ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2)
    mag_bc = math.sqrt(bc[0] ** 2 + bc[1] ** 2 + bc[2] ** 2)
    if mag_ba < 1e-8 or mag_bc < 1e-8:
        return 0.0
    cos_val = max(-1.0, min(1.0, dot / (mag_ba * mag_bc)))
    return math.degrees(math.acos(cos_val))


def _distance(a: Keypoint3D, b: Keypoint3D) -> float:
    """两点欧氏距离。"""
    return math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2)


def _kp_by_name(keypoints: list[Keypoint3D], name: str) -> Keypoint3D | None:
    """按名称查找关键点。"""
    for kp in keypoints:
        if kp.name == name:
            return kp
    return None


def _score_from_deviation(deviation: float, thresholds: tuple[float, float, float]) -> tuple[float, str]:
    """根据偏差值评分。thresholds=(优秀, 良好, 一般) 对应偏差上限。"""
    t_great, t_good, t_ok = thresholds
    if deviation <= t_great:
        return 95.0, "优秀"
    elif deviation <= t_good:
        pct = (deviation - t_great) / (t_good - t_great)
        return 95.0 - pct * 15.0, "良好"
    elif deviation <= t_ok:
        pct = (deviation - t_good) / (t_ok - t_good)
        return 80.0 - pct * 20.0, "一般"
    else:
        return max(30.0, 60.0 - (deviation - t_ok) * 3.0), "需改进"


def evaluate_posture(keypoints_3d: list[Keypoint3D], action_type: str = "shoot") -> PostureReport:
    """计算6项姿态评估指标。

    指标:
        1. 头部中线偏移 — 头部相对躯干中线的偏移度
        2. 肩膀开放度 — 左右肩水平展开角度
        3. 肘部高度 — 出手肘高于肩的程度（投篮专用）
        4. 膝盖弯曲度 — 膝关节弯曲角度（爆发力指标）
        5. 脊柱弧度 — 躯干前倾/后仰角度
        6. 站距宽度 — 双脚间距（平衡性指标）
    """
    report = PostureReport()

    nose = _kp_by_name(keypoints_3d, "nose")
    l_shoulder = _kp_by_name(keypoints_3d, "left_shoulder")
    r_shoulder = _kp_by_name(keypoints_3d, "right_shoulder")
    l_elbow = _kp_by_name(keypoints_3d, "left_elbow")
    r_elbow = _kp_by_name(keypoints_3d, "right_elbow")
    l_hip = _kp_by_name(keypoints_3d, "left_hip")
    r_hip = _kp_by_name(keypoints_3d, "right_hip")
    l_knee = _kp_by_name(keypoints_3d, "left_knee")
    r_knee = _kp_by_name(keypoints_3d, "right_knee")
    l_ankle = _kp_by_name(keypoints_3d, "left_ankle")
    r_ankle = _kp_by_name(keypoints_3d, "right_ankle")

    # 1. 头部中线偏移
    if nose and l_shoulder and r_shoulder:
        mid_x = (l_shoulder.x + r_shoulder.x) / 2
        head_offset = abs(nose.x - mid_x) * 100  # 归一化偏移
        score, level = _score_from_deviation(head_offset, (2.0, 5.0, 10.0))
        report.metrics.append(PostureMetric(
            name="head_alignment", label="头部中线",
            value=round(head_offset, 1), score=round(score, 1), level=level,
            reference="头部应与肩膀中线对齐，偏移<2%为优秀",
            suggestion="保持头部正对前方" if level in ("优秀", "良好") else "注意头部偏向一侧，影响视野和平衡",
        ))

    # 2. 肩膀开放度
    if l_shoulder and r_shoulder and l_hip and r_hip:
        shoulder_dist = _distance(l_shoulder, r_shoulder)
        hip_dist = _distance(l_hip, r_hip)
        ratio = shoulder_dist / max(hip_dist, 0.01)
        # 理想比值约 1.3-1.6
        deviation = abs(ratio - 1.45) * 10
        score, level = _score_from_deviation(deviation, (1.0, 3.0, 6.0))
        report.metrics.append(PostureMetric(
            name="shoulder_openness", label="肩膀展开",
            value=round(ratio, 2), score=round(score, 1), level=level,
            reference="肩宽/髋宽比 1.3-1.6 为理想范围",
            suggestion="肩膀自然展开" if level in ("优秀", "良好") else "肩膀过窄或过宽，调整站姿",
        ))

    # 3. 肘部高度（投篮/传球时肘部应高于肩）
    if r_elbow and r_shoulder and action_type in ("shoot", "pass"):
        elbow_above = (r_shoulder.y - r_elbow.y) * 100  # y轴向下为正，所以肩y>肘y表示肘高于肩
        score, level = _score_from_deviation(max(0, -elbow_above), (0.0, 3.0, 8.0))
        report.metrics.append(PostureMetric(
            name="elbow_height", label="肘部高度",
            value=round(elbow_above, 1), score=round(score, 1), level=level,
            reference="投篮时肘部应高于或齐平肩膀",
            suggestion="肘部位置良好" if level in ("优秀", "良好") else "出手时提高肘部，增加投篮弧度",
        ))

    # 4. 膝盖弯曲度
    if r_hip and r_knee and r_ankle:
        knee_angle = _angle_3d(r_hip, r_knee, r_ankle)
        # 理想膝弯 120-150 度（半蹲准备姿态）
        ideal_mid = 135.0
        deviation = abs(knee_angle - ideal_mid)
        score, level = _score_from_deviation(deviation, (10.0, 20.0, 35.0))
        report.metrics.append(PostureMetric(
            name="knee_bend", label="膝盖弯曲",
            value=round(knee_angle, 1), score=round(score, 1), level=level,
            reference="准备姿态膝角 120°-150° 为理想",
            suggestion="膝弯角度合适，蓄力充分" if level in ("优秀", "良好") else f"膝角{knee_angle:.0f}°，{'过直减弱爆发力' if knee_angle > 155 else '过弯增加膝盖负担'}",
        ))

    # 5. 脊柱弧度（躯干前倾角）
    if l_shoulder and r_shoulder and l_hip and r_hip:
        mid_shoulder = Keypoint3D(
            name="mid_shoulder",
            x=(l_shoulder.x + r_shoulder.x) / 2,
            y=(l_shoulder.y + r_shoulder.y) / 2,
            z=(l_shoulder.z + r_shoulder.z) / 2,
            confidence=1.0,
        )
        mid_hip = Keypoint3D(
            name="mid_hip",
            x=(l_hip.x + r_hip.x) / 2,
            y=(l_hip.y + r_hip.y) / 2,
            z=(l_hip.z + r_hip.z) / 2,
            confidence=1.0,
        )
        # 躯干前倾角度（z轴偏移）
        trunk_dx = mid_shoulder.x - mid_hip.x
        trunk_dy = mid_shoulder.y - mid_hip.y
        trunk_dz = mid_shoulder.z - mid_hip.z
        lean_angle = math.degrees(math.atan2(abs(trunk_dz), abs(trunk_dy) + 1e-8))
        score, level = _score_from_deviation(lean_angle, (8.0, 15.0, 25.0))
        report.metrics.append(PostureMetric(
            name="spine_alignment", label="脊柱挺直",
            value=round(lean_angle, 1), score=round(score, 1), level=level,
            reference="躯干前倾角<8°为挺直，>25°为过度前倾",
            suggestion="躯干挺直稳定" if level in ("优秀", "良好") else "身体前倾过多，注意挺胸收腹",
        ))

    # 6. 站距宽度
    if l_ankle and r_ankle and l_shoulder and r_shoulder:
        ankle_dist = _distance(l_ankle, r_ankle)
        shoulder_dist2 = _distance(l_shoulder, r_shoulder)
        stance_ratio = ankle_dist / max(shoulder_dist2, 0.01)
        # 理想站距约与肩同宽 (0.8-1.2)
        deviation = abs(stance_ratio - 1.0) * 10
        score, level = _score_from_deviation(deviation, (2.0, 4.0, 7.0))
        report.metrics.append(PostureMetric(
            name="stance_width", label="站距宽度",
            value=round(stance_ratio, 2), score=round(score, 1), level=level,
            reference="站距/肩宽比 0.8-1.2 为稳定",
            suggestion="站距与肩同宽，平衡良好" if level in ("优秀", "良好") else f"站距{'过窄' if stance_ratio < 0.8 else '过宽'}，调整至与肩同宽",
        ))

    # 计算综合评分
    if report.metrics:
        report.overall_score = round(
            sum(m.score for m in report.metrics) / len(report.metrics), 1
        )

    return report
