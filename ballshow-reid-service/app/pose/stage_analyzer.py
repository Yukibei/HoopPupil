"""StageAnalyzer —— 分阶段对标分析器。

将用户姿态与各动作的标准阶段进行对比，输出每个阶段的评分和改进建议。

时间复杂度: O(S * K)，S 为阶段数（最多 5），K = 17
空间复杂度: O(S)
"""

from __future__ import annotations

import math
import logging

from app.pose.biomechanics import BiomechanicsAnalyzer
from app.pose.schemas import Keypoint3D, StageAnalysis

logger = logging.getLogger(__name__)

# 各动作的标准阶段定义
ACTION_STAGES: dict[str, list[str]] = {
    "shoot": ["准备姿势", "屈膝蓄力", "起跳举球", "出手释放", "跟随下压"],
    "dribble": ["低重心准备", "手指触球", "推拉节奏", "变向切入"],
    "pass": ["观察判断", "持球准备", "发力传球", "跟随指向"],
    "defend": ["防守站位", "滑步跟随", "干扰施压", "抢断卡位"],
    "layup": ["持球突破", "迈步起跳", "单手上举", "打板/挑篮", "落地缓冲"],
    "dunk": ["加速助跑", "起跳蓄势", "腾空伸展", "扣篮下压", "安全落地"],
}

# 每个阶段的关键评价维度（简化版）
# 格式: 动作类型 -> 阶段索引 -> 评价规则列表 [(描述, 检查函数名, 权重)]
_STAGE_CRITERIA: dict[str, dict[int, list[tuple[str, str, float]]]] = {
    "shoot": {
        0: [("双脚站距适中", "_check_feet_width", 0.5), ("重心平衡", "_check_balance", 0.5)],
        1: [("膝盖弯曲充分", "_check_knee_bend", 0.6), ("躯干稳定", "_check_spine_straight", 0.4)],
        2: [("手臂抬起角度", "_check_arm_raise", 0.5), ("肘部L型", "_check_elbow_angle", 0.5)],
        3: [("手腕跟随", "_check_wrist_follow", 0.5), ("手臂伸展", "_check_arm_extend", 0.5)],
        4: [("手腕下压", "_check_wrist_down", 0.6), ("身体稳定", "_check_balance", 0.4)],
    },
}

# 默认建议模板
_DEFAULT_SUGGESTIONS: dict[str, str] = {
    "准备姿势": "保持双脚与肩同宽，重心微微前倾",
    "屈膝蓄力": "膝盖弯曲至约120度，感受腿部蓄力",
    "起跳举球": "手臂自然抬起至头部上方，肘部保持90度L型",
    "出手释放": "手臂充分伸展，手指拨球，食指指向篮筐",
    "跟随下压": "出手后手腕自然下压，保持跟随动作",
    "低重心准备": "屈膝降低重心，身体微前倾",
    "手指触球": "用手指而非掌心控球，保持手腕灵活",
    "推拉节奏": "控制运球节奏，球的反弹高度不超过腰部",
    "变向切入": "利用身体重心转移配合变向，保护球在体侧",
    "观察判断": "抬头观察场上形势，寻找最佳传球时机",
    "持球准备": "双手持球于胸前，双肘自然弯曲",
    "发力传球": "利用腰部和手臂协同发力，传球路线平直",
    "跟随指向": "传球后手指指向目标方向，保持跟随",
    "防守站位": "双脚比肩略宽，屈膝降低重心",
    "滑步跟随": "保持低重心滑步，双脚不交叉",
    "干扰施压": "手臂展开干扰视线和传球路线",
    "抢断卡位": "判断时机果断出手，卡住有利位置",
    "持球突破": "持球突破时保护好球，利用身体掩护",
    "迈步起跳": "跨大步蓄力，注意步伐节奏",
    "单手上举": "单手托球上举，利用惯性和手腕拨球",
    "打板/挑篮": "对准篮板右上角45度区域打板",
    "落地缓冲": "双脚落地，膝盖微曲缓冲，保护关节",
    "加速助跑": "最后几步加速，积蓄动能",
    "起跳蓄势": "最后一步大跨，双脚/单脚蓄力起跳",
    "腾空伸展": "身体充分伸展，手臂高举",
    "扣篮下压": "手腕用力下压扣篮，注意力量控制",
    "安全落地": "双脚着地，膝盖弯曲缓冲避免受伤",
}


class StageAnalyzer:
    """分阶段对标分析器。"""

    def __init__(self) -> None:
        self._biomechanics = BiomechanicsAnalyzer()

    def analyze_stages(
        self,
        keypoints_3d: list[Keypoint3D],
        action_type: str,
    ) -> list[StageAnalysis]:
        """将当前姿态与标准动作各阶段进行对比。

        对于图片分析，根据关键特征推断当前最可能处于的阶段，
        对当前阶段给出详细评分，其余阶段给出参考评分。

        参数:
            keypoints_3d: 17 个标准 3D 关键点。
            action_type: 动作类型。

        返回:
            StageAnalysis 列表，每个阶段一条。
        """
        stages = ACTION_STAGES.get(action_type)
        if stages is None:
            logger.warning("未知动作类型: %s，使用默认阶段", action_type)
            stages = ["当前姿态"]

        current_idx = self._infer_current_stage(keypoints_3d, action_type)
        results: list[StageAnalysis] = []

        for i, stage_name in enumerate(stages):
            if i == current_idx:
                score = self._evaluate_stage(keypoints_3d, action_type, i)
                deviation = self._describe_deviation(score)
            else:
                # 非当前阶段给参考评分（距离当前阶段越远分数越低）
                dist = abs(i - current_idx)
                score = max(0.0, 60.0 - dist * 15.0)
                deviation = "非当前阶段（参考评分）"

            suggestion = _DEFAULT_SUGGESTIONS.get(stage_name, "保持标准动作姿势")

            results.append(StageAnalysis(
                stage_name=stage_name,
                stage_index=i,
                user_score=score,
                standard_score=100.0,
                deviation=deviation,
                suggestion=suggestion,
            ))

        logger.debug("阶段分析完成: action=%s, current_stage=%d", action_type, current_idx)
        return results

    def compute_tech_score(self, stages: list[StageAnalysis]) -> float:
        """计算技术评分（所有阶段评分的加权平均）。

        当前阶段权重为 2，其余阶段权重为 1。
        """
        if not stages:
            return 0.0
        total_weight = 0.0
        weighted_sum = 0.0
        for s in stages:
            weight = 2.0 if s.deviation != "非当前阶段（参考评分）" else 1.0
            weighted_sum += s.user_score * weight
            total_weight += weight
        return weighted_sum / total_weight if total_weight > 0 else 0.0

    def _infer_current_stage(
        self, kps: list[Keypoint3D], action_type: str,
    ) -> int:
        """根据关键点特征推断当前所处阶段索引。"""
        kp_map = {kp.name: kp for kp in kps}
        stages = ACTION_STAGES.get(action_type, [])
        if not stages:
            return 0

        if action_type == "shoot":
            return self._infer_shoot_stage(kp_map)
        if action_type == "layup":
            return self._infer_layup_stage(kp_map)
        if action_type == "dunk":
            return self._infer_dunk_stage(kp_map)
        # 默认：返回中间阶段
        return len(stages) // 2

    def _infer_shoot_stage(self, kp: dict[str, Keypoint3D]) -> int:
        """推断投篮阶段。"""
        wrist = kp.get("right_wrist") or kp.get("left_wrist")
        shoulder = kp.get("right_shoulder") or kp.get("left_shoulder")
        knee = kp.get("right_knee")
        hip = kp.get("right_hip")
        if not all((wrist, shoulder, knee, hip)):
            return 0
        # 手腕远高于肩膀 -> 出手/跟随
        if wrist.y < shoulder.y - 0.15:  # type: ignore[union-attr]
            return 3
        # 手腕高于肩膀 -> 起跳举球
        if wrist.y < shoulder.y:  # type: ignore[union-attr]
            return 2
        # 膝盖弯曲明显 -> 屈膝蓄力 (prefer 3D angle via biomechanics)
        # 注意: compute_all_joint_angles 内部已有 z==0 的 2D fallback,
        # 此处的 _angle_2d 二次 fallback 仅在关键点置信度 < 0.3 被跳过时触发
        kps_list = list(kp.values())
        angles_3d = self._biomechanics.compute_all_joint_angles(kps_list)
        knee_angle = angles_3d.get("right_knee")
        if knee_angle is None:
            knee_angle = self._angle_2d(hip, knee, kp.get("right_ankle"))  # type: ignore[arg-type]
        if knee_angle is not None and knee_angle < 140:
            return 1
        return 0

    def _infer_layup_stage(self, kp: dict[str, Keypoint3D]) -> int:
        """推断上篮阶段。"""
        knee_diff = abs(
            (kp.get("left_knee") or kp["right_knee"]).y
            - (kp.get("right_knee") or kp["left_knee"]).y
        )
        wrist = kp.get("right_wrist") or kp.get("left_wrist")
        shoulder = kp.get("right_shoulder") or kp.get("left_shoulder")
        if wrist and shoulder and wrist.y < shoulder.y - 0.1:
            return 2  # 单手上举
        if knee_diff > 0.1:
            return 1  # 迈步起跳
        return 0

    def _infer_dunk_stage(self, kp: dict[str, Keypoint3D]) -> int:
        """推断扣篮阶段。"""
        wrist = kp.get("right_wrist") or kp.get("left_wrist")
        nose = kp.get("nose")
        if wrist and nose and wrist.y < nose.y - 0.1:
            return 3  # 扣篮下压
        if wrist and nose and wrist.y < nose.y:
            return 2  # 腾空伸展
        return 1  # 起跳蓄势

    def _evaluate_stage(
        self, kps: list[Keypoint3D], action_type: str, stage_idx: int,
    ) -> float:
        """评估当前阶段的动作质量（0-100）。"""
        kp_map = {kp.name: kp for kp in kps}
        avg_conf = sum(kp.confidence for kp in kps) / max(len(kps), 1)
        # 基础分 = 置信度映射
        base_score = min(100.0, avg_conf * 85.0 + 15.0)
        # 根据关键特征调整
        bonus = self._feature_bonus(kp_map, action_type, stage_idx)
        return min(100.0, base_score + bonus)

    def _feature_bonus(
        self, kp: dict[str, Keypoint3D], action_type: str, stage_idx: int,
    ) -> float:
        """根据特定阶段的关键特征给出加分/扣分。"""
        bonus = 0.0
        if action_type == "shoot" and stage_idx == 2:
            # 起跳举球：肘部接近 90 度加分 (prefer 3D angle)
            # 注意: compute_all_joint_angles 内部已有 z==0 的 2D fallback,
            # 此处的 _angle_2d 二次 fallback 仅在关键点置信度 < 0.3 被跳过时触发
            kps_list = list(kp.values())
            angles_3d = self._biomechanics.compute_all_joint_angles(kps_list)
            angle = angles_3d.get("right_elbow")
            if angle is None:
                # fallback to 2D
                angle = self._angle_2d(
                    kp.get("right_shoulder"), kp.get("right_elbow"), kp.get("right_wrist"),
                )
            if angle is not None:
                bonus += max(0, 15.0 - abs(angle - 90) * 0.5)
        return bonus

    @staticmethod
    def _angle_2d(
        a: Keypoint3D | None, b: Keypoint3D | None, c: Keypoint3D | None,
    ) -> float | None:
        """安全的二维角度计算。"""
        if any(p is None for p in (a, b, c)):
            return None
        v1 = (a.x - b.x, a.y - b.y)  # type: ignore[union-attr]
        v2 = (c.x - b.x, c.y - b.y)  # type: ignore[union-attr]
        dot = v1[0] * v2[0] + v1[1] * v2[1]
        mag1 = math.sqrt(v1[0] ** 2 + v1[1] ** 2)
        mag2 = math.sqrt(v2[0] ** 2 + v2[1] ** 2)
        if mag1 < 1e-8 or mag2 < 1e-8:
            return None
        cos_val = max(-1.0, min(1.0, dot / (mag1 * mag2)))
        return math.degrees(math.acos(cos_val))

    @staticmethod
    def _describe_deviation(score: float) -> str:
        """根据评分描述偏差等级。"""
        if score >= 85:
            return "动作标准，偏差很小"
        if score >= 70:
            return "动作基本到位，有小幅偏差"
        if score >= 50:
            return "动作存在明显偏差，需要纠正"
        return "动作偏差较大，建议重点练习"
