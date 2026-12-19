"""SafetyChecker —— 运动安全检查引擎。

接收 3D 关键点 -> 计算各关节角度 -> 对比安全阈值 -> 输出 SafetyDiagnosis 列表。

时间复杂度: O(J)，J 为关节规则数量（默认 7）
空间复杂度: O(J)
"""

from __future__ import annotations

import math
import logging

from app.pose.schemas import Keypoint3D, SafetyDiagnosis

logger = logging.getLogger(__name__)

# 默认安全规则：关节名 -> 安全范围 + 风险描述
# safe: 安全角度范围（低风险）
# warning: 警告角度范围（中风险）
# injury: 可能导致的伤病
# suggestion: 对应建议
_DEFAULT_RULES: dict[str, dict] = {
    "knee": {
        "safe": (90, 170),
        "injury": "前交叉韧带损伤",
        "suggestion": "膝盖弯曲角度应保持在90-170度之间，避免过度屈膝或超伸",
    },
    "elbow": {
        "safe": (30, 170),
        "injury": "肘关节过伸损伤",
        "suggestion": "肘部角度应保持在30-170度之间，出手时避免手肘完全锁死",
    },
    "shoulder": {
        "safe": (20, 160),
        "injury": "肩袖撕裂",
        "suggestion": "肩部外展角度不宜过大，投篮时保持自然舒展",
    },
    "hip": {
        "safe": (80, 175),
        "injury": "髋关节唇损伤",
        "suggestion": "髋关节屈曲角度保持在80度以上，避免过度弯腰",
    },
    "spine": {
        "safe": (150, 180),
        "injury": "腰椎间盘突出",
        "suggestion": "保持躯干相对直立，避免过度前倾或侧弯",
    },
    "ankle": {
        "safe": (70, 130),
        "injury": "踝关节扭伤",
        "suggestion": "落地时保持踝关节稳定，避免内翻或外翻角度过大",
    },
    "wrist": {
        "safe": (120, 180),
        "injury": "腕管综合征",
        "suggestion": "运球和投篮时保持手腕自然角度，避免过度弯折",
    },
}

# 关节角度计算定义：关节名 -> (关键点A名, 关键点B名(顶点), 关键点C名)
_JOINT_DEFINITIONS: dict[str, tuple[str, str, str]] = {
    "knee": ("left_hip", "left_knee", "left_ankle"),
    "elbow": ("left_shoulder", "left_elbow", "left_wrist"),
    "shoulder": ("left_elbow", "left_shoulder", "left_hip"),
    "hip": ("left_shoulder", "left_hip", "left_knee"),
    "ankle": ("left_knee", "left_ankle", "left_hip"),
    "wrist": ("left_elbow", "left_wrist", "left_hip"),
}

# 脊柱特殊处理：使用左肩 - 脊柱中点 - 左髋


class SafetyChecker:
    """运动安全检查引擎。"""

    def __init__(self, rules: dict[str, dict] | None = None) -> None:
        self._rules = rules if rules is not None else _DEFAULT_RULES

    def check(
        self,
        keypoints: list[Keypoint3D],
        action_type: str | None = None,
    ) -> list[SafetyDiagnosis]:
        """检查所有关节安全性。

        参数:
            keypoints: 17 个标准 3D 关键点。
            action_type: 可选，动作类型（预留用于动作特化规则）。

        返回:
            SafetyDiagnosis 列表，仅包含有风险的关节。
        """
        angles = self._compute_joint_angles(keypoints)
        diagnoses: list[SafetyDiagnosis] = []

        for joint_name, angle in angles.items():
            rule = self._rules.get(joint_name)
            if rule is None:
                continue

            safe_low, safe_high = rule["safe"]
            risk_level = self._assess_risk(angle, safe_low, safe_high)

            if risk_level == "low":
                continue

            diagnoses.append(SafetyDiagnosis(
                joint_name=joint_name,
                current_angle=angle,
                safe_range=(safe_low, safe_high),
                risk_level=risk_level,
                injury_type=rule["injury"],
                suggestion=rule["suggestion"],
            ))

        logger.debug("安全检查完成: %d 项风险", len(diagnoses))
        return diagnoses

    def compute_safety_score(self, diagnoses: list[SafetyDiagnosis]) -> float:
        """根据诊断结果计算安全评分 0-100。

        扣分规则: high 扣 20 分, medium 扣 10 分, low 扣 5 分。
        """
        score = 100.0
        for d in diagnoses:
            if d.risk_level == "high":
                score -= 20.0
            elif d.risk_level == "medium":
                score -= 10.0
            else:
                score -= 5.0
        return max(0.0, score)

    @staticmethod
    def _angle_3d(a: Keypoint3D, b: Keypoint3D, c: Keypoint3D) -> float:
        """计算三点 3D 夹角（度），b 为顶点。

        返回 [0, 180] 之间的角度值。
        """
        v1 = (a.x - b.x, a.y - b.y, a.z - b.z)
        v2 = (c.x - b.x, c.y - b.y, c.z - b.z)
        dot = v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]
        mag1 = math.sqrt(v1[0] ** 2 + v1[1] ** 2 + v1[2] ** 2)
        mag2 = math.sqrt(v2[0] ** 2 + v2[1] ** 2 + v2[2] ** 2)
        if mag1 < 1e-8 or mag2 < 1e-8:
            return 0.0
        cos_val = max(-1.0, min(1.0, dot / (mag1 * mag2)))
        return math.degrees(math.acos(cos_val))

    @staticmethod
    def _assess_risk(angle: float, safe_low: float, safe_high: float) -> str:
        """根据角度偏离安全范围的程度评估风险等级。"""
        if safe_low <= angle <= safe_high:
            return "low"
        # 偏离幅度
        deviation = min(abs(angle - safe_low), abs(angle - safe_high))
        if deviation > 30:
            return "high"
        if deviation > 15:
            return "medium"
        return "low"

    def _compute_joint_angles(self, kps: list[Keypoint3D]) -> dict[str, float]:
        """计算所有关节角度。

        对于左右对称关节，计算两侧并取更危险的一侧（偏离更大的角度）。
        """
        kp_map = {kp.name: kp for kp in kps}
        angles: dict[str, float] = {}

        for joint_name, (a_name, b_name, c_name) in _JOINT_DEFINITIONS.items():
            # 左侧
            left_angle = self._safe_angle(kp_map, a_name, b_name, c_name)
            # 右侧（替换 left_ 为 right_）
            r_a = a_name.replace("left_", "right_")
            r_b = b_name.replace("left_", "right_")
            r_c = c_name.replace("left_", "right_")
            right_angle = self._safe_angle(kp_map, r_a, r_b, r_c)

            # 取偏离安全范围更大的一侧
            if left_angle is not None and right_angle is not None:
                angles[joint_name] = self._pick_riskier(
                    left_angle, right_angle, joint_name,
                )
            elif left_angle is not None:
                angles[joint_name] = left_angle
            elif right_angle is not None:
                angles[joint_name] = right_angle

        # 脊柱：左肩 - 脊柱中点 - 左髋
        spine_angle = self._compute_spine_angle(kp_map)
        if spine_angle is not None:
            angles["spine"] = spine_angle

        return angles

    def _safe_angle(
        self,
        kp_map: dict[str, Keypoint3D],
        a: str, b: str, c: str,
    ) -> float | None:
        """安全计算三点角度，任一关键点缺失或置信度过低则返回 None。"""
        pts = [kp_map.get(n) for n in (a, b, c)]
        if any(p is None or p.confidence < 0.3 for p in pts):
            return None
        return self._angle_3d(pts[0], pts[1], pts[2])  # type: ignore[arg-type]

    def _pick_riskier(
        self, left: float, right: float, joint_name: str,
    ) -> float:
        """选择偏离安全范围更大的角度值。"""
        rule = self._rules.get(joint_name)
        if rule is None:
            return left
        safe_low, safe_high = rule["safe"]
        mid = (safe_low + safe_high) / 2
        if abs(left - mid) >= abs(right - mid):
            return left
        return right

    @staticmethod
    def _compute_spine_angle(kp_map: dict[str, Keypoint3D]) -> float | None:
        """计算躯干弯曲度（左肩 - 脊柱中点 - 左髋）。"""
        ls = kp_map.get("left_shoulder")
        rs = kp_map.get("right_shoulder")
        lh = kp_map.get("left_hip")
        rh = kp_map.get("right_hip")
        if any(p is None or p.confidence < 0.3 for p in (ls, rs, lh, rh)):
            return None
        # 脊柱中点 = 肩中点和髋中点的连线中点
        mid = Keypoint3D(
            name="spine_mid",
            x=(ls.x + rs.x + lh.x + rh.x) / 4,
            y=(ls.y + rs.y + lh.y + rh.y) / 4,
            z=(ls.z + rs.z + lh.z + rh.z) / 4,
            confidence=1.0,
        )
        return SafetyChecker._angle_3d(ls, mid, lh)  # type: ignore[arg-type]
