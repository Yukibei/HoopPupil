import builtins
import unittest
from unittest import mock

import numpy as np

from app.demo.detector import PlayerDetector


class ClipPlayerDetectorFallbackTest(unittest.TestCase):
    def test_player_detector_returns_empty_when_ultralytics_missing(self) -> None:
        original_import = builtins.__import__

        def failing_import(name, globals=None, locals=None, fromlist=(), level=0):
            if name == "ultralytics":
                raise ModuleNotFoundError("No module named 'ultralytics'")
            return original_import(name, globals, locals, fromlist, level)

        with mock.patch("builtins.__import__", side_effect=failing_import):
            detector = PlayerDetector()

        self.assertFalse(detector.available)
        detections = detector.detect(np.zeros((32, 32, 3), dtype=np.uint8))
        self.assertEqual([], detections)


if __name__ == "__main__":
    unittest.main()
