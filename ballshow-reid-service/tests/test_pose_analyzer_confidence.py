import unittest
from types import SimpleNamespace

from app.pose.analyzer import (
    _apply_all_zero_confidence_fallback,
    _resolve_landmark_confidence,
)
from app.pose.schemas import Keypoint


class PoseAnalyzerConfidenceTest(unittest.TestCase):
    def test_resolve_landmark_confidence_should_prefer_visibility(self) -> None:
        landmark = SimpleNamespace(visibility=0.72, presence=0.41)

        self.assertAlmostEqual(_resolve_landmark_confidence(landmark), 0.72)

    def test_resolve_landmark_confidence_should_fallback_to_presence(self) -> None:
        landmark = SimpleNamespace(visibility=0.0, presence=0.63)

        self.assertAlmostEqual(_resolve_landmark_confidence(landmark), 0.63)

    def test_apply_all_zero_confidence_fallback_should_raise_valid_points(self) -> None:
        keypoints = [
            Keypoint(name="nose", x=0.32, y=0.18, confidence=0.0),
            Keypoint(name="left_shoulder", x=0.41, y=0.37, confidence=0.0),
            Keypoint(name="right_shoulder", x=0.58, y=0.36, confidence=0.0),
        ]

        result = _apply_all_zero_confidence_fallback(keypoints)

        self.assertTrue(all(point.confidence > 0.0 for point in result))

    def test_apply_all_zero_confidence_fallback_should_keep_empty_pose_zeroed(self) -> None:
        keypoints = [
            Keypoint(name="nose", x=0.0, y=0.0, confidence=0.0),
            Keypoint(name="left_shoulder", x=0.0, y=0.0, confidence=0.0),
        ]

        result = _apply_all_zero_confidence_fallback(keypoints)

        self.assertEqual(result, keypoints)


if __name__ == "__main__":
    unittest.main()
