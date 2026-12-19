import unittest

import numpy as np

from app.court.calibrator import CalibrationResult
from app.court.support.calibration.candidates import CalibrationFrame, build_candidate_frame_indices, select_best_calibration


class FakeCalibrator:
    def __init__(self, results_by_marker: dict[int, CalibrationResult]) -> None:
        self._results_by_marker = results_by_marker
        self.applied_result: CalibrationResult | None = None

    def calibrate_auto(self, frame, court_type: str = "indoor") -> CalibrationResult:
        marker = int(frame[0, 0, 0])
        return self._results_by_marker[marker]

    def apply_calibration_result(self, result: CalibrationResult) -> None:
        self.applied_result = result


class CourtCalibrationSelectionTest(unittest.TestCase):
    def test_build_candidate_frame_indices_stays_within_search_window(self) -> None:
        indices = build_candidate_frame_indices(total_frames=300, fps=30.0, search_seconds=5.0, max_samples=6)

        self.assertEqual(0, indices[0])
        self.assertLessEqual(indices[-1], 150)
        self.assertEqual(sorted(set(indices)), indices)
        self.assertLessEqual(len(indices), 6)

    def test_select_best_calibration_prefers_better_auto_candidate(self) -> None:
        samples = [
            CalibrationFrame(frame_idx=0, time_sec=0.0, frame=np.full((1, 1, 1), 0, dtype=np.uint8)),
            CalibrationFrame(frame_idx=45, time_sec=1.5, frame=np.full((1, 1, 1), 1, dtype=np.uint8)),
            CalibrationFrame(frame_idx=90, time_sec=3.0, frame=np.full((1, 1, 1), 2, dtype=np.uint8)),
        ]
        calibrator = FakeCalibrator(
            {
                0: CalibrationResult(success=True, source="line", inlier_ratio=0.7, reprojection_error=0.4),
                1: CalibrationResult(
                    success=True,
                    source="keypoint",
                    visible_keypoint_count=5,
                    inlier_ratio=0.8,
                    reprojection_error=0.3,
                ),
                2: CalibrationResult(
                    success=True,
                    source="keypoint",
                    visible_keypoint_count=6,
                    inlier_ratio=0.9,
                    reprojection_error=0.1,
                ),
            }
        )

        result = select_best_calibration(samples=samples, calibrator=calibrator, court_type="indoor")

        self.assertIsNotNone(result)
        assert result is not None
        self.assertEqual("keypoint", result.source)
        self.assertEqual(90, result.frame_idx)
        self.assertAlmostEqual(3.0, result.time_sec)
        self.assertEqual(result, calibrator.applied_result)

    def test_select_best_calibration_returns_none_when_all_candidates_fail(self) -> None:
        samples = [CalibrationFrame(frame_idx=0, time_sec=0.0, frame=np.full((1, 1, 1), 0, dtype=np.uint8))]
        calibrator = FakeCalibrator(
            {
                0: CalibrationResult(success=False, source="keypoint", message="no corners"),
            }
        )

        result = select_best_calibration(samples=samples, calibrator=calibrator, court_type="indoor")

        self.assertIsNone(result)
        self.assertIsNone(calibrator.applied_result)


if __name__ == "__main__":
    unittest.main()
