import unittest
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np

from app.pose import io_utils


class _FakeAnalyzer:
    def __init__(self, tag: str) -> None:
        self.tag = tag
        self.calls = 0

    def analyze(self, _frame):
        self.calls += 1
        return SimpleNamespace(keypoints=[self.tag])


class PoseIoUtilsTest(unittest.TestCase):
    def test_frames_to_2d_keypoints_should_use_default_pose_analyzer(self) -> None:
        frames = [np.zeros((2, 2, 3), dtype=np.uint8) for _ in range(2)]
        video_analyzer = _FakeAnalyzer("video")
        default_analyzer = _FakeAnalyzer("default")

        with patch.object(io_utils.runtime, "get_video_pose_analyzer", return_value=video_analyzer, create=True), patch.object(
            io_utils.runtime,
            "get_pose_analyzer",
            return_value=default_analyzer,
        ):
            result = io_utils.frames_to_2d_keypoints(frames)

        self.assertEqual([["default"], ["default"]], result)
        self.assertEqual(0, video_analyzer.calls)
        self.assertEqual(2, default_analyzer.calls)


if __name__ == "__main__":
    unittest.main()
