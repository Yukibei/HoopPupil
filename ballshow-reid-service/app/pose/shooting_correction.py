"""投篮纠正引擎 — 借鉴 motion-tracker 的规则引擎框架.

基于3D关键点的角度规则，诊断投篮姿态问题并生成中文纠正建议。
每条规则独立评分，最终输出诊断列表+综合评级。
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

from app.pose.schemas import Keypoint3D


@dataclass(frozen=True)
class CorrectionItem:
    """单条纠正建议。"""
    rule_id: str            # 规则标识
    joint: str              # 关联关节
    category: str           # 分类：form/power/balance/safety
    severity: str           # critical/warning/info/good
    title: str              # 问题标题
    current_value: float    # 当前测量值
    ideal_range: str        # 理想范围描述
    correction: str         # 纠正建议
    drill: str              # 推荐训练动作


@dataclass
class CorrectionReport:
    """纠正报告。"""
    action_type: str = "shoot"
    overall_grade: str = "B"        # S/A/B/C/D
    form_score: float = 0.0         # 投篮姿势分 0-100
    items: list[CorrectionItem] = field(default_factory=list)
    summary: str = ""               # 总结性评语


def _angle_3d(a: Keypoint3D, b: Keypoint3D, c: Keypoint3D) -> float:
    """三点关节角度，b 为顶点。"""
    ba = (a.x - b.x, a.y - b.y, a.z - b.z)
    bc = (c.x - b.x, c.y - b.y, c.z - b.z)
    dot = ba[0] * bc[0] + ba[1] * bc[1] + ba[2] * bc[2]
    mag_a = math.sqrt(sum(x * x for x in ba))
    mag_b = math.sqrt(sum(x * x for x in bc))
    if mag_a < 1e-8 or mag_b < 1e-8:
        return 0.0
    return math.degrees(math.acos(max(-1.0, min(1.0, dot / (mag_a * mag_b)))))


def _kp(keypoints: list[Keypoint3D], name: str) -> Keypoint3D | None:
    for kp in keypoints:
        if kp.name == name:
            return kp
    return None


# ---- 规则定义 ----

def _check_elbow_angle(kps: list[Keypoint3D]) -> CorrectionItem | None:
    """规则1: 肘关节角度 — 出手时应在 80°-100°（L型）。"""
    shoulder = _kp(kps, "right_shoulder")
    elbow = _kp(kps, "right_elbow")
    wrist = _kp(kps, "right_wrist")
    if not all([shoulder, elbow, wrist]):
        return None
    angle = _angle_3d(shoulder, elbow, wrist)
    if 80 <= angle <= 100:
        return CorrectionItem(
            rule_id="elbow_angle", joint="右肘", category="form",
            severity="good", title="肘关节角度标准",
            current_value=round(angle, 1), ideal_range="80°-100°",
            correction="肘关节呈标准L型，出手角度良好",
            drill="保持当前投篮习惯",
        )
    elif angle < 80:
        return CorrectionItem(
            rule_id="elbow_angle", joint="右肘", category="form",
            severity="warning", title="肘关节过度弯曲",
            current_value=round(angle, 1), ideal_range="80°-100°",
            correction=f"肘关节角度{angle:.0f}°过小，出手力量传导受限，尝试适当打开肘部",
            drill="面墙投篮练习：距墙30cm，确保肘部不碰墙面",
        )
    else:
        return CorrectionItem(
            rule_id="elbow_angle", joint="右肘", category="form",
            severity="warning", title="肘关节不够弯曲",
            current_value=round(angle, 1), ideal_range="80°-100°",
            correction=f"肘关节角度{angle:.0f}°偏大，投篮弧度可能不足",
            drill="单手托球练习：肘部保持90°，原地上推10次×3组",
        )


def _check_elbow_alignment(kps: list[Keypoint3D]) -> CorrectionItem | None:
    """规则2: 肘部内收 — 肘应在肩正下方，不外展。"""
    shoulder = _kp(kps, "right_shoulder")
    elbow = _kp(kps, "right_elbow")
    if not all([shoulder, elbow]):
        return None
    lateral_offset = abs(elbow.x - shoulder.x) * 100
    if lateral_offset < 4:
        return CorrectionItem(
            rule_id="elbow_alignment", joint="右肘", category="form",
            severity="good", title="肘部内收到位",
            current_value=round(lateral_offset, 1), ideal_range="<4%偏移",
            correction="肘部正对篮筐，出手线路直",
            drill="保持当前肘部位置",
        )
    else:
        direction = "外展" if elbow.x > shoulder.x else "内收过度"
        return CorrectionItem(
            rule_id="elbow_alignment", joint="右肘", category="form",
            severity="critical" if lateral_offset > 8 else "warning",
            title=f"肘部{direction}",
            current_value=round(lateral_offset, 1), ideal_range="<4%偏移",
            correction=f"肘部横向偏移{lateral_offset:.0f}%，会导致球偏左/偏右，注意肘部正对篮筐",
            drill="镜前投篮：对镜子练习空手投篮，观察肘部是否外翻",
        )


def _check_knee_bend(kps: list[Keypoint3D]) -> CorrectionItem | None:
    """规则3: 膝盖弯曲度 — 投篮蓄力需要适当弯膝。"""
    hip = _kp(kps, "right_hip")
    knee = _kp(kps, "right_knee")
    ankle = _kp(kps, "right_ankle")
    if not all([hip, knee, ankle]):
        return None
    angle = _angle_3d(hip, knee, ankle)
    if 120 <= angle <= 155:
        return CorrectionItem(
            rule_id="knee_bend", joint="右膝", category="power",
            severity="good", title="下肢蓄力充分",
            current_value=round(angle, 1), ideal_range="120°-155°",
            correction="膝盖弯曲适中，蹬地发力传导良好",
            drill="保持当前下蹲深度",
        )
    elif angle > 155:
        return CorrectionItem(
            rule_id="knee_bend", joint="右膝", category="power",
            severity="warning", title="膝盖弯曲不足",
            current_value=round(angle, 1), ideal_range="120°-155°",
            correction=f"膝角{angle:.0f}°接近站直，缺乏下肢蓄力，投篮力量主要靠上肢",
            drill="深蹲投篮练习：先半蹲再起跳出手，感受腿部发力",
        )
    else:
        return CorrectionItem(
            rule_id="knee_bend", joint="右膝", category="power",
            severity="info", title="膝盖弯曲过深",
            current_value=round(angle, 1), ideal_range="120°-155°",
            correction=f"膝角{angle:.0f}°弯曲较深，可能导致起跳过慢",
            drill="四分之一蹲跳投：控制下蹲幅度，追求快速起跳",
        )


def _check_shoulder_level(kps: list[Keypoint3D]) -> CorrectionItem | None:
    """规则4: 肩膀水平 — 双肩应基本水平。"""
    l_shoulder = _kp(kps, "left_shoulder")
    r_shoulder = _kp(kps, "right_shoulder")
    if not all([l_shoulder, r_shoulder]):
        return None
    tilt = abs(l_shoulder.y - r_shoulder.y) * 100
    if tilt < 3:
        return CorrectionItem(
            rule_id="shoulder_level", joint="双肩", category="balance",
            severity="good", title="双肩水平稳定",
            current_value=round(tilt, 1), ideal_range="<3%偏差",
            correction="身体重心平衡，双肩基本水平",
            drill="保持当前姿态",
        )
    else:
        higher = "左" if l_shoulder.y < r_shoulder.y else "右"
        return CorrectionItem(
            rule_id="shoulder_level", joint="双肩", category="balance",
            severity="warning" if tilt < 6 else "critical",
            title=f"{higher}肩偏高",
            current_value=round(tilt, 1), ideal_range="<3%偏差",
            correction=f"双肩高度差{tilt:.1f}%，{higher}肩偏高，影响出手稳定性",
            drill="平衡板站立投篮：在平衡板上练习空手投篮动作",
        )


def _check_wrist_follow_through(kps: list[Keypoint3D]) -> CorrectionItem | None:
    """规则5: 手腕跟随 — 出手后手腕应低于肘部（下压跟随）。"""
    elbow = _kp(kps, "right_elbow")
    wrist = _kp(kps, "right_wrist")
    if not all([elbow, wrist]):
        return None
    # y 轴向下为正（MediaPipe 坐标），手腕 y > 肘部 y 表示手腕在肘部下方
    follow = (wrist.y - elbow.y) * 100
    if follow > 2:
        return CorrectionItem(
            rule_id="wrist_follow", joint="右腕", category="form",
            severity="good", title="手腕跟随到位",
            current_value=round(follow, 1), ideal_range=">2%下压",
            correction="出手后手腕自然下压（鹅颈），旋转充分",
            drill="保持出手后手腕定型1秒钟",
        )
    else:
        return CorrectionItem(
            rule_id="wrist_follow", joint="右腕", category="form",
            severity="warning", title="手腕跟随不足",
            current_value=round(follow, 1), ideal_range=">2%下压",
            correction="出手后手腕未充分下压，可能导致球旋转不足、弧度低",
            drill="鹅颈定型练习：每次投篮后手腕保持下压姿态2秒",
        )


def _check_body_lean(kps: list[Keypoint3D]) -> CorrectionItem | None:
    """规则6: 身体前倾/后仰 — 投篮时躯干应基本垂直。"""
    l_shoulder = _kp(kps, "left_shoulder")
    r_shoulder = _kp(kps, "right_shoulder")
    l_hip = _kp(kps, "left_hip")
    r_hip = _kp(kps, "right_hip")
    if not all([l_shoulder, r_shoulder, l_hip, r_hip]):
        return None
    mid_sh_z = (l_shoulder.z + r_shoulder.z) / 2
    mid_hip_z = (l_hip.z + r_hip.z) / 2
    lean = (mid_sh_z - mid_hip_z) * 100
    abs_lean = abs(lean)
    if abs_lean < 3:
        return CorrectionItem(
            rule_id="body_lean", joint="躯干", category="balance",
            severity="good", title="躯干垂直稳定",
            current_value=round(lean, 1), ideal_range="前后偏移<3%",
            correction="身体重心稳定，没有明显前倾或后仰",
            drill="保持当前躯干姿态",
        )
    else:
        direction = "前倾" if lean > 0 else "后仰"
        return CorrectionItem(
            rule_id="body_lean", joint="躯干", category="balance",
            severity="warning" if abs_lean < 6 else "critical",
            title=f"身体{direction}",
            current_value=round(lean, 1), ideal_range="前后偏移<3%",
            correction=f"躯干{direction}{abs_lean:.1f}%，影响出手稳定性和落地平衡",
            drill="靠墙投篮练习：背靠墙壁，感受垂直发力的感觉",
        )


# ---- 主入口 ----

_ALL_RULES = [
    _check_elbow_angle,
    _check_elbow_alignment,
    _check_knee_bend,
    _check_shoulder_level,
    _check_wrist_follow_through,
    _check_body_lean,
]


def analyze_shooting_form(
    keypoints_3d: list[Keypoint3D],
    action_type: str = "shoot",
) -> CorrectionReport:
    """运行全部投篮纠正规则，生成报告。"""
    items: list[CorrectionItem] = []
    for rule_fn in _ALL_RULES:
        item = rule_fn(keypoints_3d)
        if item is not None:
            items.append(item)

    # 计算姿势分
    if items:
        severity_scores = {"good": 100, "info": 75, "warning": 50, "critical": 25}
        total = sum(severity_scores.get(it.severity, 50) for it in items)
        form_score = round(total / len(items), 1)
    else:
        form_score = 0.0

    # 评级
    if form_score >= 90:
        grade, summary = "S", "投篮姿态接近教科书标准，保持住！"
    elif form_score >= 80:
        grade, summary = "A", "投篮姿态良好，有小幅优化空间"
    elif form_score >= 65:
        grade, summary = "B", "投篮姿态基本合格，建议重点改进标记为warning的项目"
    elif form_score >= 50:
        grade, summary = "C", "投篮姿态有明显问题，需要系统训练"
    else:
        grade, summary = "D", "投篮姿态需要从基础重新练起"

    # 按严重程度排序：critical > warning > info > good
    severity_order = {"critical": 0, "warning": 1, "info": 2, "good": 3}
    items.sort(key=lambda x: severity_order.get(x.severity, 9))

    return CorrectionReport(
        action_type=action_type,
        overall_grade=grade,
        form_score=form_score,
        items=items,
        summary=summary,
    )
