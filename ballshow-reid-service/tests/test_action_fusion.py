"""PP-TSM 融合策略模块测试。"""
import unittest

from app.action.fusion import fuse_shot_detection, fuse_with_temporal, merge_to_pose_space
from app.action.schemas import ActionPrediction


def _make_prediction(action_type: str, confidence: float, action_id: int = 0) -> ActionPrediction:
    """辅助函数：构造测试用 ActionPrediction。"""
    label_map = {
        "three_pointer": "三分球", "two_pointer": "两分球", "dunk": "扣篮",
        "free_throw": "罚球", "jump_ball": "跳球", "block": "盖帽", "steal": "抢断",
    }
    return ActionPrediction(
        action_id=action_id,
        action_type=action_type,
        action_label=label_map.get(action_type, "未知"),
        confidence=confidence,
    )


class FuseWithTemporalTest(unittest.TestCase):
    """PP-TSM 与 temporal_pose 融合测试。"""

    def test_high_confidence_pptsm_dominates(self) -> None:
        """PP-TSM 置信度 >= 0.85 时应主导结果。"""
        temporal_votes = {"shoot": 0.6, "dribble": 0.2, "defend": 0.1, "pass": 0.05, "layup": 0.03, "dunk": 0.02}
        pptsm = _make_prediction("dunk", 0.92)
        fused = fuse_with_temporal(temporal_votes, pptsm)
        best = max(fused, key=fused.get)
        self.assertEqual(best, "dunk")

    def test_moderate_confidence_blends(self) -> None:
        """中等置信度时应加权融合。"""
        temporal_votes = {"shoot": 0.7, "dribble": 0.1, "defend": 0.1, "pass": 0.05, "layup": 0.03, "dunk": 0.02}
        pptsm = _make_prediction("three_pointer", 0.6)  # maps to "shoot"
        fused = fuse_with_temporal(temporal_votes, pptsm)
        # shoot 应该被增强
        self.assertGreater(fused["shoot"], temporal_votes["shoot"] * 0.4)

    def test_returns_all_actions(self) -> None:
        """融合结果应包含所有 pose 动作类型。"""
        temporal_votes = {"shoot": 0.5, "defend": 0.3}
        pptsm = _make_prediction("block", 0.7)  # maps to "defend"
        fused = fuse_with_temporal(temporal_votes, pptsm)
        self.assertIn("shoot", fused)
        self.assertIn("defend", fused)

    def test_unknown_prediction_keeps_temporal_votes(self) -> None:
        """unknown 结果不应污染已有投票。"""
        temporal_votes = {"shoot": 0.6, "defend": 0.2}
        pptsm = _make_prediction("unknown", 0.98, action_id=-1)
        fused = fuse_with_temporal(temporal_votes, pptsm)
        self.assertEqual(fused, temporal_votes)


class FuseShotDetectionTest(unittest.TestCase):
    """投篮检测融合测试。"""

    def test_both_agree_shoot_gets_bonus(self) -> None:
        """规则和 PP-TSM 都认为是投篮时，置信度应有加成。"""
        pptsm = _make_prediction("three_pointer", 0.8)
        result = fuse_shot_detection("shoot", 0.7, pptsm)
        self.assertEqual(result.action_type, "shoot")
        self.assertEqual(result.detail_type, "three_pointer")
        # 一致性加成
        self.assertGreater(result.confidence, 0.7)

    def test_pptsm_dunk_overrides(self) -> None:
        """PP-TSM 高置信度认为扣篮时应覆盖规则分类器。"""
        pptsm = _make_prediction("dunk", 0.9)
        result = fuse_shot_detection("shoot", 0.5, pptsm)
        self.assertEqual(result.action_type, "dunk")

    def test_detail_type_preserved(self) -> None:
        """融合结果应保留 PP-TSM 的细分类型。"""
        pptsm = _make_prediction("free_throw", 0.7)
        result = fuse_shot_detection("shoot", 0.6, pptsm)
        self.assertEqual(result.detail_type, "free_throw")
        self.assertEqual(result.detail_label, "罚球")

    def test_low_pptsm_confidence_defers_to_rule(self) -> None:
        """PP-TSM 置信度低于规则分类器时，应采用规则结果。"""
        pptsm = _make_prediction("steal", 0.3)
        result = fuse_shot_detection("shoot", 0.8, pptsm)
        self.assertEqual(result.action_type, "shoot")
        self.assertGreaterEqual(result.confidence, 0.8)

    def test_unknown_prediction_preserves_rule_result(self) -> None:
        """unknown 结果应回退到规则分类器。"""
        pptsm = _make_prediction("unknown", 0.96, action_id=-1)
        result = fuse_shot_detection("shoot", 0.82, pptsm)
        self.assertEqual(result.action_type, "shoot")
        self.assertEqual(result.detail_type, "unknown")
        self.assertAlmostEqual(result.confidence, 0.82)


class MergeToPoseSpaceTest(unittest.TestCase):
    """7 类 → 6 类映射测试。"""

    def test_three_pointer_maps_to_shoot(self) -> None:
        pptsm = _make_prediction("three_pointer", 0.9)
        pose_type, pose_label, conf = merge_to_pose_space(pptsm)
        self.assertEqual(pose_type, "shoot")
        self.assertEqual(pose_label, "投篮")
        self.assertAlmostEqual(conf, 0.9)

    def test_dunk_maps_to_dunk(self) -> None:
        pptsm = _make_prediction("dunk", 0.95)
        pose_type, pose_label, conf = merge_to_pose_space(pptsm)
        self.assertEqual(pose_type, "dunk")
        self.assertEqual(pose_label, "扣篮")

    def test_block_maps_to_defend(self) -> None:
        pptsm = _make_prediction("block", 0.75)
        pose_type, pose_label, conf = merge_to_pose_space(pptsm)
        self.assertEqual(pose_type, "defend")


if __name__ == "__main__":
    unittest.main()
