import unittest

from app.training.hoop_detector import HoopDetector
from app.training.shot_tracker import ShotTracker


def _ball(x: float, y: float, size: float = 0.03) -> dict:
    return {"x": x, "y": y, "w": size, "h": size, "confidence": 0.9}


class TrainingShotTrackerTest(unittest.TestCase):
    def test_rising_uses_previous_frame_as_release_and_cumulative_drop_enters_descending(self) -> None:
        hoop = HoopDetector()
        hoop.set_manual_position(0.42, 0.58, width=0.08, height=0.04)
        tracker = ShotTracker()

        sequence = [0.62, 0.56, 0.49, 0.42, 0.42, 0.421, 0.423, 0.433, 0.441]
        for index, y in enumerate(sequence):
            result = tracker.update(_ball(0.45, y, size=0.0), hoop.position, now=index * 0.1)

        self.assertIsNone(result)
        self.assertEqual("ball_descending", tracker.phase.value)
        self.assertIsNotNone(tracker.current_attempt)
        self.assertAlmostEqual(0.62, tracker.current_attempt.release_point["y"], places=3)
        self.assertAlmostEqual(0.42, tracker.current_attempt.peak_point["y"], places=3)
        self.assertAlmostEqual(0.20, tracker.current_attempt.arc_height, places=3)

    def test_timeout_does_not_record_miss_for_invalid_arc(self) -> None:
        hoop = HoopDetector()
        hoop.set_manual_position(0.45, 0.25, width=0.08, height=0.04)
        tracker = ShotTracker()

        tracker.update(_ball(0.4, 0.5), hoop.position, now=0.0)
        tracker.update(_ball(0.4, 0.45), hoop.position, now=0.1)
        tracker.update(_ball(0.4, 0.46), hoop.position, now=0.2)
        tracker.update(_ball(0.4, 0.47), hoop.position, now=0.3)
        tracker.update(_ball(0.4, 0.48), hoop.position, now=0.4)

        result = tracker.update(None, hoop.position, now=3.6)

        self.assertIsNone(result)
        self.assertEqual(0, tracker.stats.total_shots)
        self.assertEqual("idle", tracker.phase.value)


if __name__ == "__main__":
    unittest.main()
