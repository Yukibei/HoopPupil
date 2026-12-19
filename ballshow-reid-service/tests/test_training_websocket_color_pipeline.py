import base64
import io
import unittest

import numpy as np
from PIL import Image

from app.training import websocket_handler


class _FakePoseResult:
    def __init__(self) -> None:
        self.keypoints = []


class _FakePoseAnalyzer:
    def __init__(self) -> None:
        self.last_frame = None

    def analyze(self, frame):
        self.last_frame = frame.copy()
        return _FakePoseResult()


class _FakeBallDetector:
    def __init__(self) -> None:
        self.available = True
        self.last_ball_result = {"x": 0.1, "y": 0.2, "w": 0.3, "h": 0.4}
        self.last_frame = None

    def detect_full(self, frame):
        self.last_frame = frame.copy()
        return type("Full", (), {"rims": [], "has_made": False})()


class TrainingWebSocketColorPipelineTest(unittest.TestCase):
    def test_decode_base64_image_returns_bgr(self) -> None:
        image = Image.new("RGB", (1, 1), (255, 0, 0))
        buffer = io.BytesIO()
        image.save(buffer, format="PNG")
        payload = "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode("ascii")

        decoded = websocket_handler._decode_base64_image(payload)

        self.assertEqual((1, 1, 3), decoded.shape)
        self.assertTrue(np.array_equal(np.array([0, 0, 255], dtype=np.uint8), decoded[0, 0]))

    def test_sync_inference_full_uses_rgb_for_pose_and_bgr_for_detector(self) -> None:
        pose_analyzer = _FakePoseAnalyzer()
        detector = _FakeBallDetector()
        frame_bgr = np.array([[[0, 0, 255]]], dtype=np.uint8)

        _, _, _, ball_bbox, _ = websocket_handler._sync_inference_full(
            pose_analyzer,
            frame_bgr,
            detector,
        )

        self.assertEqual(detector.last_ball_result, ball_bbox)
        self.assertTrue(np.array_equal(frame_bgr, detector.last_frame))
        self.assertTrue(
            np.array_equal(
                np.array([[[255, 0, 0]]], dtype=np.uint8),
                pose_analyzer.last_frame,
            )
        )


if __name__ == "__main__":
    unittest.main()
