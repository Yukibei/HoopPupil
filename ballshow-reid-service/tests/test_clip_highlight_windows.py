import unittest

from app.demo.scoring.highlight import _events_to_segments, _merge_reference_segments
from app.demo.scoring.rules import ConfirmLevel
from app.demo.scoring.scorer import ScoreEvent


def make_event(time_sec: float) -> ScoreEvent:
    return ScoreEvent(
        frame_idx=int(time_sec * 30),
        time_sec=time_sec,
        person_id=None,
        confidence=0.68,
        level=ConfirmLevel.MEDIUM,
        trigger="near_rim+made",
    )


class ClipHighlightWindowTest(unittest.TestCase):
    def test_long_reference_presence_window_stays_centered_on_scoring_attack(self) -> None:
        event = make_event(42.0)
        segments = _events_to_segments(
            [event],
            fps=30.0,
            duration=60.0,
            pad_before=3.0,
            pad_after=2.0,
            reference_segments=[(26.0, 46.0)],
        )

        self.assertEqual(1, len(segments))
        start, end = segments[0]
        self.assertGreaterEqual(start, 35.0)
        self.assertLessEqual(start, 37.5)
        self.assertGreaterEqual(end, 43.0)
        self.assertLessEqual(end, 44.5)
        self.assertLessEqual(end - start, 8.5)

    def test_fragmented_reference_windows_with_sampling_gaps_extend_to_full_attack(self) -> None:
        event = make_event(42.0)
        reference_windows = _merge_reference_segments(
            [
                {"start_sec": 34.0, "end_sec": 35.1},
                {"start_sec": 37.2, "end_sec": 38.4},
                {"start_sec": 40.5, "end_sec": 42.3},
            ]
        )
        segments = _events_to_segments(
            [event],
            fps=30.0,
            duration=60.0,
            pad_before=3.0,
            pad_after=2.0,
            reference_segments=reference_windows,
        )

        self.assertEqual(1, len(segments))
        start, end = segments[0]
        self.assertGreaterEqual(start, 35.0)
        self.assertLessEqual(start, 37.5)
        self.assertGreaterEqual(end, 43.0)
        self.assertLessEqual(end - start, 8.5)

    def test_reference_segment_extends_clip_toward_full_attack(self) -> None:
        event = make_event(42.0)
        segments = _events_to_segments(
            [event],
            fps=30.0,
            duration=60.0,
            pad_before=3.0,
            pad_after=2.0,
            reference_segments=[(34.0, 42.3)],
        )

        self.assertEqual(1, len(segments))
        start, end = segments[0]
        self.assertGreaterEqual(start, 35.0)
        self.assertLessEqual(start, 37.5)
        self.assertGreaterEqual(end, 43.0)
        self.assertLessEqual(end - start, 8.5)

    def test_without_reference_segment_uses_default_event_window(self) -> None:
        event = make_event(42.0)
        segments = _events_to_segments(
            [event],
            fps=30.0,
            duration=60.0,
            pad_before=3.0,
            pad_after=2.0,
            reference_segments=[],
        )

        self.assertEqual([(39.0, 44.0)], segments)


if __name__ == "__main__":
    unittest.main()
