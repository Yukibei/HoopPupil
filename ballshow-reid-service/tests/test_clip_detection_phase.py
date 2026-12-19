import unittest

from app.clip.detection_phase import collect_frame_detections, normalize_detect_interval
from app.demo.scoring.detector import FrameDetections


class _FakeDetector:
    def __init__(self) -> None:
        self.calls: list[int] = []

    def detect_frame(self, frame, frame_idx: int) -> FrameDetections:
        self.calls.append(frame_idx)
        return FrameDetections(frame_idx=frame_idx)


class ClipDetectionPhaseTest(unittest.TestCase):
    def test_collect_frame_detections_respects_interval(self) -> None:
        detector = _FakeDetector()
        frames = ["f0", "f1", "f2", "f3", "f4"]

        results, stats = collect_frame_detections(frames, detector, detect_interval=2)

        self.assertEqual([0, 2, 4], detector.calls)
        self.assertEqual(5, len(results))
        self.assertEqual(3, stats.sampled_frames)
        self.assertEqual(2, stats.detect_interval)
        self.assertEqual(1, results[1].frame_idx)
        self.assertFalse(results[1].persons)
        self.assertFalse(results[3].balls)

    def test_normalize_detect_interval_guards_invalid_values(self) -> None:
        self.assertEqual(1, normalize_detect_interval(None))
        self.assertEqual(1, normalize_detect_interval("abc"))
        self.assertEqual(1, normalize_detect_interval(0))
        self.assertEqual(15, normalize_detect_interval("15"))


if __name__ == "__main__":
    unittest.main()
