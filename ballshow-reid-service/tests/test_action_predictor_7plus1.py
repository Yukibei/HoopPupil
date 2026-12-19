"""PP-TSM 7+1 聚合逻辑测试。"""

from __future__ import annotations

import unittest

import numpy as np

from app.action.onnx_predictor import (
    aggregate_k400_probs_to_scores_8,
    build_prediction_from_scores_8,
)


class ActionPredictor7Plus1Test(unittest.TestCase):
    """7+1 适配头应能稳定给出篮球类或 unknown。"""

    def test_non_basketball_signal_maps_to_unknown(self) -> None:
        probs = np.zeros(400, dtype=np.float64)
        probs[5] = 1.0
        scores_8 = aggregate_k400_probs_to_scores_8(probs)
        prediction = build_prediction_from_scores_8(scores_8)
        self.assertEqual(prediction.action_type, "unknown")
        self.assertGreaterEqual(prediction.confidence, 0.99)

    def test_direct_shoot_signal_is_not_forced_unknown(self) -> None:
        probs = np.zeros(400, dtype=np.float64)
        probs[296] = 1.0
        scores_8 = aggregate_k400_probs_to_scores_8(probs)
        prediction = build_prediction_from_scores_8(scores_8)
        self.assertNotEqual(prediction.action_type, "unknown")
        self.assertEqual(prediction.action_type, "three_pointer")
        self.assertGreaterEqual(prediction.confidence, 0.99)

    def test_low_margin_forces_unknown(self) -> None:
        scores_8 = np.array([0.51, 0.46, 0.0, 0.0, 0.0, 0.0, 0.0, 0.03], dtype=np.float64)
        prediction = build_prediction_from_scores_8(scores_8)
        self.assertEqual(prediction.action_type, "unknown")

    def test_top_k_keeps_unknown_entry(self) -> None:
        probs = np.zeros(400, dtype=np.float64)
        probs[107] = 0.85
        probs[220] = 0.15
        scores_8 = aggregate_k400_probs_to_scores_8(probs)
        prediction = build_prediction_from_scores_8(scores_8)
        top_types = [item[0] for item in prediction.top_k]
        self.assertIn("unknown", top_types)
        self.assertIn("dunk", top_types)


if __name__ == "__main__":
    unittest.main()
