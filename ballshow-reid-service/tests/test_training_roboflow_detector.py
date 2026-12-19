import unittest

import httpx

from app.demo.scoring.detector import FrameDetections
from app.training.ball_detector_roboflow import RoboflowBallDetector


class _FakeDetection:
    def __init__(
        self,
        class_name: str,
        confidence: float,
        *,
        x: float = 50.0,
        y: float = 25.0,
        width: float = 20.0,
        height: float = 10.0,
    ) -> None:
        self.class_name = class_name
        self.confidence = confidence
        self.x = x
        self.y = y
        self.width = width
        self.height = height

    @property
    def x1(self) -> float:
        return self.x - self.width / 2

    @property
    def y1(self) -> float:
        return self.y - self.height / 2


class _FakeBasketballDetector:
    def __init__(self) -> None:
        self.calls = []

    def detect_frame(self, frame, frame_idx: int, confidence: float | None = None):
        confidence = round(float(confidence or 0.0), 2)
        self.calls.append(confidence)
        if confidence >= 0.35:
            return FrameDetections(
                frame_idx=frame_idx,
                balls=[_FakeDetection("ball", 0.38)],
                rims=[],
            )
        return FrameDetections(
            frame_idx=frame_idx,
            balls=[_FakeDetection("ball", 0.38)],
            rims=[_FakeDetection("rim", 0.13)],
        )


class _Always403BasketballDetector:
    def __init__(self) -> None:
        self.calls = 0

    def detect_frame(self, frame, frame_idx: int, confidence: float | None = None):
        self.calls += 1
        request = httpx.Request("POST", "https://detect.roboflow.com/basketball-xil7x/1")
        response = httpx.Response(403, request=request)
        raise httpx.HTTPStatusError("403 Forbidden", request=request, response=response)


class _FakeRuntimeFallbackDetector:
    def __init__(self) -> None:
        self.calls = 0

    def detect(self, frame):
        self.calls += 1
        return {
            "x": 0.1,
            "y": 0.2,
            "w": 0.08,
            "h": 0.08,
            "confidence": 0.67,
        }

    def reset(self) -> None:
        self.calls = 0


class TrainingRoboflowDetectorTest(unittest.TestCase):
    def _build_detector(self) -> RoboflowBallDetector:
        detector = object.__new__(RoboflowBallDetector)
        detector._detect_every_n = 1
        detector._frame_count = 0
        detector._confidence = 0.35
        detector._last_ball_result = None
        detector._last_full_result = None
        detector._last_ball_center_px = None
        detector._last_rim_center_px = None
        detector._last_rim_size_px = None
        detector._frames_since_rim = 0
        detector._rim_alias_streak = 0
        detector._hosted_failure_count = 0
        detector._hosted_disabled = False
        detector._runtime_fallback_detector = None
        detector._available = True
        detector._detector = _FakeBasketballDetector()
        return detector

    def test_detect_full_retries_with_lower_confidence_when_rim_missing(self) -> None:
        detector = self._build_detector()

        detections = detector.detect_full(__import__("numpy").zeros((100, 200, 3), dtype="uint8"))

        self.assertEqual([0.35, 0.12], detector._detector.calls)
        self.assertEqual(1, len(detections.rims))
        self.assertEqual(1, len(detections.balls))
        self.assertEqual(0.1, round(detector.last_ball_result["w"], 3))

    def test_update_last_ball_result_prefers_continuous_ball_over_rim_alias(self) -> None:
        detector = self._build_detector()
        detector._last_ball_result = {"x": 0.14, "y": 0.24, "w": 0.08, "h": 0.08, "confidence": 0.71}

        detections = FrameDetections(
            frame_idx=1,
            balls=[
                _FakeDetection("ball", 0.74, x=40.0, y=34.0, width=16.0, height=16.0),
                _FakeDetection("ball", 0.82, x=96.0, y=50.0, width=22.0, height=12.0),
            ],
            rims=[_FakeDetection("rim", 0.79, x=96.0, y=50.0, width=24.0, height=14.0)],
        )

        detector._update_last_ball_result(detections, __import__("numpy").zeros((100, 200, 3), dtype="uint8"))

        self.assertIsNotNone(detector.last_ball_result)
        center_x = detector.last_ball_result["x"] + detector.last_ball_result["w"] / 2
        center_y = detector.last_ball_result["y"] + detector.last_ball_result["h"] / 2
        self.assertAlmostEqual(0.2, center_x, places=2)
        self.assertAlmostEqual(0.34, center_y, places=2)

    def test_update_last_ball_result_ignores_recent_rim_alias_without_current_rim(self) -> None:
        detector = self._build_detector()
        detector._last_ball_result = {"x": 0.12, "y": 0.24, "w": 0.08, "h": 0.08, "confidence": 0.71}
        detector._last_rim_center_px = (96.0, 50.0)
        detector._last_rim_size_px = (24.0, 14.0)
        detector._frames_since_rim = 3

        detections = FrameDetections(
            frame_idx=2,
            balls=[
                _FakeDetection("ball", 0.82, x=96.0, y=50.0, width=22.0, height=12.0),
                _FakeDetection("ball", 0.66, x=40.0, y=34.0, width=16.0, height=16.0),
            ],
            rims=[],
        )

        detector._update_last_ball_result(detections, __import__("numpy").zeros((100, 200, 3), dtype="uint8"))

        self.assertIsNotNone(detector.last_ball_result)
        center_x = detector.last_ball_result["x"] + detector.last_ball_result["w"] / 2
        center_y = detector.last_ball_result["y"] + detector.last_ball_result["h"] / 2
        self.assertAlmostEqual(0.2, center_x, places=2)
        self.assertAlmostEqual(0.34, center_y, places=2)

    def test_update_last_ball_result_suppresses_stationary_rim_alias(self) -> None:
        detector = self._build_detector()
        frame = __import__("numpy").zeros((100, 200, 3), dtype="uint8")
        detections = FrameDetections(
            frame_idx=1,
            balls=[_FakeDetection("ball", 0.81, x=96.0, y=50.0, width=22.0, height=12.0)],
            rims=[_FakeDetection("rim", 0.8, x=96.0, y=50.0, width=24.0, height=14.0)],
        )

        detector._update_last_ball_result(detections, frame)
        detector._update_last_ball_result(detections, frame)
        detector._update_last_ball_result(detections, frame)

        self.assertIsNone(detector.last_ball_result)

    def test_update_last_ball_result_suppresses_stationary_recent_rim_alias(self) -> None:
        detector = self._build_detector()
        frame = __import__("numpy").zeros((100, 200, 3), dtype="uint8")
        detector._last_rim_center_px = (96.0, 50.0)
        detector._last_rim_size_px = (24.0, 14.0)
        detector._frames_since_rim = 1
        detections = FrameDetections(
            frame_idx=2,
            balls=[_FakeDetection("ball", 0.81, x=96.0, y=50.0, width=22.0, height=12.0)],
            rims=[],
        )

        detector._update_last_ball_result(detections, frame)
        detector._update_last_ball_result(detections, frame)
        detector._update_last_ball_result(detections, frame)

        self.assertIsNone(detector.last_ball_result)

    def test_detect_full_falls_back_to_local_detector_after_hosted_403(self) -> None:
        detector = self._build_detector()
        detector._detector = _Always403BasketballDetector()
        detector._runtime_fallback_detector = _FakeRuntimeFallbackDetector()
        frame = __import__("numpy").zeros((100, 200, 3), dtype="uint8")

        detections = detector.detect_full(frame)

        self.assertTrue(detector._hosted_disabled)
        self.assertEqual(1, detector._hosted_failure_count)
        self.assertEqual(1, detector._detector.calls)
        self.assertEqual(1, detector._runtime_fallback_detector.calls)
        self.assertEqual(1, len(detections.balls))
        self.assertEqual(0, len(detections.rims))
        self.assertIsNotNone(detector.last_ball_result)

        detector.detect_full(frame)

        self.assertEqual(1, detector._detector.calls)
        self.assertEqual(2, detector._runtime_fallback_detector.calls)


if __name__ == "__main__":
    unittest.main()
