import unittest

from app.training.ball_detector_enhanced import EnhancedBallDetector


class TrainingEnhancedBallDetectorTest(unittest.TestCase):
    def test_select_with_tracking_ignores_large_size_jump(self) -> None:
        detector = object.__new__(EnhancedBallDetector)
        detector._tracked_pos = (0.5, 0.5)
        detector._tracked_size = 100.0

        selected = detector._select_with_tracking(
            [
                {"cx": 0.505, "cy": 0.502, "area": 420.0, "confidence": 0.9},
                {"cx": 0.53, "cy": 0.52, "area": 118.0, "confidence": 0.6},
            ]
        )

        self.assertIsNotNone(selected)
        self.assertAlmostEqual(118.0, selected["area"])

    def test_is_stationary_track_detects_small_center_gap(self) -> None:
        detector = object.__new__(EnhancedBallDetector)
        detector._tracked_pos = (0.4, 0.4)

        self.assertTrue(
            detector._is_stationary_track(
                {"cx": 0.405, "cy": 0.404, "area": 120.0, "confidence": 0.7}
            )
        )
        self.assertFalse(
            detector._is_stationary_track(
                {"cx": 0.43, "cy": 0.44, "area": 120.0, "confidence": 0.7}
            )
        )


if __name__ == "__main__":
    unittest.main()
