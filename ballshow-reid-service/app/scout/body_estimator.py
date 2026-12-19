"""身体特征估算器 —— 基于头身比和关节比例估算身高、臂展、体型。

原理:
    1. 身高估算: 头顶到脚踝的归一化距离 x 参考身高比例
    2. 臂展估算: 左手腕到右手腕距离 x 校正系数
    3. 体型分类: 基于肩宽/髋宽比

时间复杂度: O(K), K=17 关键点数
空间复杂度: O(1)
"""

from __future__ import annotations

import logging
import math

from app.pose.schemas import Keypoint
from app.scout.schemas import BodyEstimation

logger = logging.getLogger(__name__)

# ---------- 人体测量学常数 ----------

# 标准身高约等于 7.5 个头长
HEAD_TO_HEIGHT_RATIO = 7.5

# 臂展与身高的平均比例（NBA 球员普遍 > 1.0）
WINGSPAN_HEIGHT_RATIO = 1.03

# 无参考身高时，默认男性平均身高 (cm)
DEFAULT_REFERENCE_HEIGHT = 175.0

# 低置信度阈值，低于此值的关键点不参与计算
_MIN_CONFIDENCE = 0.15


class BodyEstimator:
    """通过骨骼关键点估算身体特征。

    使用方法:
        estimator = BodyEstimator()
        body = estimator.estimate(keypoints, reference_height_cm=180.0)
    """

    def estimate(
        self,
        keypoints: list[Keypoint],
        reference_height_cm: float | None = None,
    ) -> BodyEstimation:
        """估算身体特征。

        参数:
            keypoints: 17 个标准关键点列表（归一化坐标 [0,1]）。
            reference_height_cm: 已知参考身高(cm)，为 None 时使用默认值。

        返回:
            BodyEstimation 包含身高、臂展、体型、头身比、臂展比。
        """
        kp_map = {kp.name: kp for kp in keypoints}
        ref_h = reference_height_cm or DEFAULT_REFERENCE_HEIGHT

        head_body = self._compute_head_body_ratio(kp_map)
        est_height = self._estimate_height(kp_map, ref_h, head_body)
        est_wingspan = self._estimate_wingspan(kp_map, est_height)
        arm_span_ratio = est_wingspan / est_height if est_height > 0 else 1.0
        body_type = self._classify_body_type(kp_map)

        result = BodyEstimation(
            est_height_cm=est_height,
            est_wingspan_cm=est_wingspan,
            body_type=body_type,
            head_body_ratio=head_body,
            arm_span_ratio=arm_span_ratio,
        )
        logger.debug(
            "身体估算: height=%.1fcm wingspan=%.1fcm type=%s",
            est_height, est_wingspan, body_type,
        )
        return result

    def _compute_head_body_ratio(self, kp: dict[str, Keypoint]) -> float:
        """计算头身比（身高像素 / 头长像素）。

        头长: 鼻子到肩膀中点的距离 x 1.2（补偿头顶不可见）
        身高: 肩膀中点到脚踝中点
        """
        nose = kp.get("nose")
        l_shoulder = kp.get("left_shoulder")
        r_shoulder = kp.get("right_shoulder")
        l_ankle = kp.get("left_ankle")
        r_ankle = kp.get("right_ankle")

        if not all(p and p.confidence >= _MIN_CONFIDENCE
                   for p in [nose, l_shoulder, r_shoulder, l_ankle, r_ankle]):
            return HEAD_TO_HEIGHT_RATIO  # 关键点不全时返回默认值

        assert nose and l_shoulder and r_shoulder and l_ankle and r_ankle

        shoulder_mid_y = (l_shoulder.y + r_shoulder.y) / 2
        ankle_mid_y = (l_ankle.y + r_ankle.y) / 2

        # 头长估算: 鼻子到肩膀中点的垂直距离 x 1.2（补偿头顶）
        head_len = abs(shoulder_mid_y - nose.y) * 1.2
        if head_len < 0.01:
            return HEAD_TO_HEIGHT_RATIO

        # 全身高度: 鼻子到脚踝 + 头顶补偿
        body_height = abs(ankle_mid_y - nose.y) + head_len * 0.2
        if body_height < 0.05:
            return HEAD_TO_HEIGHT_RATIO

        return body_height / head_len

    def _estimate_height(
        self,
        kp: dict[str, Keypoint],
        ref_height: float,
        head_body_ratio: float,
    ) -> float:
        """基于头身比估算身高(cm)。

        NBA 球员头身比典型范围 7.5-8.5; 普通人约 7.0-7.5。
        利用头身比偏差对参考身高进行微调。
        """
        # 头身比越大，倾向越高
        ratio_diff = head_body_ratio - HEAD_TO_HEIGHT_RATIO
        # 每偏差 1.0 约对应 +-5cm
        adjustment = ratio_diff * 5.0
        estimated = ref_height + adjustment
        # 限制在合理范围 150-230cm
        return max(150.0, min(230.0, estimated))

    def _estimate_wingspan(
        self,
        kp: dict[str, Keypoint],
        height_cm: float,
    ) -> float:
        """估算臂展(cm)。

        优先使用手腕间距和肩宽来推断臂展/身高比例，
        无有效数据时退回统计平均比例。
        """
        l_wrist = kp.get("left_wrist")
        r_wrist = kp.get("right_wrist")
        l_shoulder = kp.get("left_shoulder")
        r_shoulder = kp.get("right_shoulder")

        if not all(p and p.confidence >= _MIN_CONFIDENCE
                   for p in [l_wrist, r_wrist, l_shoulder, r_shoulder]):
            return height_cm * WINGSPAN_HEIGHT_RATIO

        assert l_wrist and r_wrist and l_shoulder and r_shoulder

        wrist_dist = math.sqrt(
            (l_wrist.x - r_wrist.x) ** 2 + (l_wrist.y - r_wrist.y) ** 2
        )
        shoulder_width = math.sqrt(
            (l_shoulder.x - r_shoulder.x) ** 2
            + (l_shoulder.y - r_shoulder.y) ** 2
        )

        if shoulder_width < 0.01:
            return height_cm * WINGSPAN_HEIGHT_RATIO

        # 臂展 / 肩宽 的典型比值约 3.2-3.8
        span_shoulder_ratio = wrist_dist / shoulder_width
        # 将比值映射为臂展/身高比
        # 比值越大 -> 手臂越伸展 -> 臂展比越高
        arm_ratio = 0.95 + (span_shoulder_ratio - 2.5) * 0.04
        arm_ratio = max(0.95, min(1.15, arm_ratio))

        return height_cm * arm_ratio

    def _classify_body_type(self, kp: dict[str, Keypoint]) -> str:
        """基于肩宽/髋宽比分类体型。

        slim:     比值 < 1.3
        athletic: 1.3 - 1.5
        muscular: 1.5 - 1.7
        heavy:    > 1.7
        """
        l_shoulder = kp.get("left_shoulder")
        r_shoulder = kp.get("right_shoulder")
        l_hip = kp.get("left_hip")
        r_hip = kp.get("right_hip")

        if not all(p and p.confidence >= _MIN_CONFIDENCE
                   for p in [l_shoulder, r_shoulder, l_hip, r_hip]):
            return "athletic"  # 数据不足时返回默认值

        assert l_shoulder and r_shoulder and l_hip and r_hip

        shoulder_w = abs(l_shoulder.x - r_shoulder.x)
        hip_w = abs(l_hip.x - r_hip.x)

        if hip_w < 0.01:
            return "athletic"

        ratio = shoulder_w / hip_w

        if ratio < 1.3:
            return "slim"
        if ratio < 1.5:
            return "athletic"
        if ratio < 1.7:
            return "muscular"
        return "heavy"
