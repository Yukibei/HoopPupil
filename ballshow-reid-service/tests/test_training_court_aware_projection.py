import unittest
from unittest.mock import patch

import numpy as np

from app.training.court_aware import TrainingCourtAware


class TrainingCourtAwareProjectionTest(unittest.TestCase):
    def test_projected_hoop_keeps_locked_side_and_holds_last_position(self) -> None:
        points = [(0.0, 0.0)] * 27
        points[6] = (48.0, 220.0)
        points[26] = (592.0, 220.0)

        calibrator = type(
            "FakeCalibrator",
            (),
            {
                "_homography": np.eye(3, dtype="float32"),
                "_locked_half_side": "right",
            },
        )()
        aware = TrainingCourtAware(calibrator=calibrator)
        aware._is_calibrated = True
        frame = np.zeros((480, 640, 3), dtype="uint8")

        with patch("app.training.court_aware.FULL_COURT_KEYPOINTS", points):
            first = aware.project_hoop_position(frame)
            points[26] = (960.0, 220.0)
            second = aware.project_hoop_position(frame)

        self.assertIsNotNone(first)
        self.assertIsNotNone(second)
        self.assertGreater(first["x"], 0.8)
        self.assertEqual(first, second)


if __name__ == "__main__":
    unittest.main()
