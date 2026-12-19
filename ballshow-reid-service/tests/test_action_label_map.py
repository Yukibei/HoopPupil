"""PP-TSM 标签映射模块测试。"""
import unittest

from app.action.label_map import (
    ACTION_LABELS,
    PPTSM_TO_POSE,
    get_action_info,
    get_clip_weight,
    get_pose_label,
    get_pose_type,
    load_label_map_from_file,
)


class ActionLabelMapTest(unittest.TestCase):
    """标签定义和映射的正确性测试。"""

    def test_all_7_classes_defined(self) -> None:
        """必须有 7 类动作定义（ID 0-6）。"""
        self.assertEqual(len(ACTION_LABELS), 7)
        for i in range(7):
            self.assertIn(i, ACTION_LABELS)

    def test_get_action_info_valid_id(self) -> None:
        action_type, label, weight = get_action_info(0)
        self.assertEqual(action_type, "three_pointer")
        self.assertEqual(label, "三分球")
        self.assertGreater(weight, 0)

    def test_get_action_info_invalid_id(self) -> None:
        action_type, label, weight = get_action_info(999)
        self.assertEqual(action_type, "unknown")
        self.assertEqual(weight, 0.0)

    def test_all_pptsm_types_mapped_to_pose(self) -> None:
        """每个 PP-TSM 7 类都必须映射到 pose 6 类空间。"""
        for _id, (action_type, _label, _w) in ACTION_LABELS.items():
            pose_type = get_pose_type(action_type)
            self.assertNotEqual(pose_type, "unknown",
                                f"PP-TSM type '{action_type}' has no pose mapping")

    def test_pose_type_values_in_valid_set(self) -> None:
        """映射结果必须在 pose 6 类范围内。"""
        valid_pose_types = {"shoot", "dribble", "pass", "defend", "layup", "dunk"}
        for pptsm_type, pose_type in PPTSM_TO_POSE.items():
            self.assertIn(pose_type, valid_pose_types,
                          f"'{pptsm_type}' mapped to invalid pose type '{pose_type}'")

    def test_get_pose_label_known(self) -> None:
        self.assertEqual(get_pose_label("shoot"), "投篮")
        self.assertEqual(get_pose_label("dunk"), "扣篮")

    def test_get_pose_label_unknown(self) -> None:
        self.assertEqual(get_pose_label("nonexistent"), "未知")

    def test_clip_weights_in_range(self) -> None:
        """剪辑权重应在 0.0-1.0 之间。"""
        for _id, (_t, _label, weight) in ACTION_LABELS.items():
            self.assertGreaterEqual(weight, 0.0)
            self.assertLessEqual(weight, 1.0)

    def test_get_clip_weight_known(self) -> None:
        self.assertAlmostEqual(get_clip_weight("dunk"), 0.98)
        self.assertAlmostEqual(get_clip_weight("three_pointer"), 0.95)

    def test_get_clip_weight_unknown(self) -> None:
        self.assertAlmostEqual(get_clip_weight("nonexistent"), 0.5)

    def test_load_label_map_fallback_on_missing_file(self) -> None:
        """文件不存在时回退到内置定义。"""
        result = load_label_map_from_file("/nonexistent/path.json")
        self.assertEqual(result, ACTION_LABELS)


if __name__ == "__main__":
    unittest.main()
