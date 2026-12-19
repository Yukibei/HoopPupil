import unittest
from unittest.mock import patch

import numpy as np

from app.court.calibrator import CalibrationResult, CourtCalibrator
from app.court.support.court_keypoints import FULL_COURT_KEYPOINTS


def _build_calibration_result(homography: np.ndarray) -> CalibrationResult:
    return CalibrationResult(
        success=True,
        source="keypoint",
        inlier_ratio=1.0,
        visible_keypoint_count=8,
        reprojection_error=0.1,
        homography=homography,
    )


def _build_image_to_court_homography(
    rim_court_x: float,
    rim_court_y: float,
    rim_img_x: float,
    rim_img_y: float,
) -> np.ndarray:
    court_to_image = np.array(
        [
            [20.0, 0.0, rim_img_x - 20.0 * rim_court_x],
            [0.0, 10.0, rim_img_y - 10.0 * rim_court_y],
            [0.0, 0.0, 1.0],
        ],
        dtype=np.float64,
    )
    return np.linalg.inv(court_to_image)


class CourtCalibratorBehaviorTest(unittest.TestCase):
    def test_pick_best_half_prefers_inverse_mapped_rim_near_expected_edge(self) -> None:
        calibrator = CourtCalibrator()
        frame = np.zeros((720, 1280, 3), dtype=np.uint8)
        mask = np.ones((4, 1), dtype=np.uint8)
        left_h = _build_image_to_court_homography(1.60, 7.62, 534.0, 425.0)
        right_h = _build_image_to_court_homography(27.05, 7.62, 925.0, 421.0)

        with (
            patch(
                "app.court.calibrator.cv2.findHomography",
                side_effect=[(left_h, mask), (right_h, mask)],
            ),
            patch(
                "app.court.calibrator.compute_reprojection_error",
                side_effect=[0.116, 0.121],
            ),
            patch.object(CourtCalibrator, "_score_half_candidates", return_value=None),
        ):
            result = calibrator._pick_best_half(
                frame=frame,
                left_img=[(100.0, 600.0), (120.0, 520.0), (140.0, 440.0), (160.0, 360.0)],
                left_court=[FULL_COURT_KEYPOINTS[i] for i in (0, 6, 10, 14)],
                right_img=[(900.0, 600.0), (920.0, 520.0), (940.0, 440.0), (960.0, 360.0)],
                right_court=[FULL_COURT_KEYPOINTS[i] for i in (18, 22, 26, 32)],
                visible_count=8,
            )

        self.assertTrue(result.success)
        self.assertIsNotNone(result.homography)
        self.assertTrue(np.allclose(right_h, result.homography))

    def test_pick_best_half_respects_preferred_side_override(self) -> None:
        calibrator = CourtCalibrator()
        frame = np.zeros((720, 1280, 3), dtype=np.uint8)
        mask = np.ones((4, 1), dtype=np.uint8)
        left_h = _build_image_to_court_homography(1.60, 7.62, 128.0, 418.0)
        right_h = _build_image_to_court_homography(27.05, 7.62, 925.0, 421.0)

        with (
            patch(
                "app.court.calibrator.cv2.findHomography",
                side_effect=[(left_h, mask), (right_h, mask)],
            ),
            patch(
                "app.court.calibrator.compute_reprojection_error",
                side_effect=[0.30, 0.05],
            ),
        ):
            result = calibrator._pick_best_half(
                frame=frame,
                left_img=[(100.0, 600.0), (120.0, 520.0), (140.0, 440.0), (160.0, 360.0)],
                left_court=[FULL_COURT_KEYPOINTS[i] for i in (0, 6, 10, 14)],
                right_img=[(900.0, 600.0), (920.0, 520.0), (940.0, 440.0), (960.0, 360.0)],
                right_court=[FULL_COURT_KEYPOINTS[i] for i in (18, 22, 26, 32)],
                visible_count=8,
                preferred_side="left",
            )

        self.assertTrue(result.success)
        self.assertIsNotNone(result.homography)
        self.assertTrue(np.allclose(left_h, result.homography))

    def test_apply_calibration_result_uses_configured_ema_alpha(self) -> None:
        calibrator = CourtCalibrator(homography_ema_alpha=0.8)
        h_old = np.eye(3, dtype=np.float64)
        h_new = np.array(
            [
                [1.0, 0.0, 10.0],
                [0.0, 1.0, 0.0],
                [0.0, 0.0, 1.0],
            ],
            dtype=np.float64,
        )

        calibrator.apply_calibration_result(_build_calibration_result(h_old))
        calibrator.apply_calibration_result(_build_calibration_result(h_new))

        expected = 0.2 * h_old + 0.8 * h_new
        self.assertTrue(np.allclose(expected, calibrator._homography))

    def test_camera_cut_resets_homography_smoothing_reference(self) -> None:
        calibrator = CourtCalibrator(homography_ema_alpha=0.8)
        h_old = np.eye(3, dtype=np.float64)
        h_new = np.array(
            [
                [1.0, 0.0, 10.0],
                [0.0, 1.0, 0.0],
                [0.0, 0.0, 1.0],
            ],
            dtype=np.float64,
        )
        frame_a = np.zeros((64, 64, 3), dtype=np.uint8)
        frame_b = np.full((64, 64, 3), 255, dtype=np.uint8)

        calibrator.apply_calibration_result(_build_calibration_result(h_old))
        calibrator.detect_camera_cut(frame_a)
        self.assertTrue(calibrator.detect_camera_cut(frame_b))
        calibrator.apply_calibration_result(_build_calibration_result(h_new))

        self.assertTrue(np.allclose(h_new, calibrator._homography))

    def test_pick_best_half_keeps_locked_side_until_camera_cut(self) -> None:
        calibrator = CourtCalibrator()
        frame = np.zeros((720, 1280, 3), dtype=np.uint8)
        mask = np.ones((4, 1), dtype=np.uint8)
        right_h1 = _build_image_to_court_homography(27.05, 7.62, 925.0, 421.0)
        left_h1 = _build_image_to_court_homography(1.60, 7.62, 534.0, 425.0)
        right_h2 = _build_image_to_court_homography(27.05, 7.62, 910.0, 430.0)
        left_h2 = _build_image_to_court_homography(1.60, 7.62, 420.0, 430.0)

        with (
            patch(
                "app.court.calibrator.cv2.findHomography",
                side_effect=[(left_h1, mask), (right_h1, mask), (left_h2, mask), (right_h2, mask)],
            ),
            patch(
                "app.court.calibrator.compute_reprojection_error",
                side_effect=[0.116, 0.121, 0.10, 0.10],
            ),
            patch.object(CourtCalibrator, "_score_half_candidates", return_value=None),
        ):
            first = calibrator._pick_best_half(
                frame=frame,
                left_img=[(100.0, 600.0), (120.0, 520.0), (140.0, 440.0), (160.0, 360.0)],
                left_court=[FULL_COURT_KEYPOINTS[i] for i in (0, 6, 10, 14)],
                right_img=[(900.0, 600.0), (920.0, 520.0), (940.0, 440.0), (960.0, 360.0)],
                right_court=[FULL_COURT_KEYPOINTS[i] for i in (18, 22, 26, 32)],
                visible_count=8,
            )
            second = calibrator._pick_best_half(
                frame=frame,
                left_img=[(100.0, 600.0), (120.0, 520.0), (140.0, 440.0), (160.0, 360.0)],
                left_court=[FULL_COURT_KEYPOINTS[i] for i in (0, 6, 10, 14)],
                right_img=[(900.0, 600.0), (920.0, 520.0), (940.0, 440.0), (960.0, 360.0)],
                right_court=[FULL_COURT_KEYPOINTS[i] for i in (18, 22, 26, 32)],
                visible_count=8,
            )

        self.assertTrue(np.allclose(right_h1, first.homography))
        self.assertTrue(np.allclose(right_h2, second.homography))



if __name__ == "__main__":
    unittest.main()
