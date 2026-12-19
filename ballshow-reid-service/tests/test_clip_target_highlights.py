from types import SimpleNamespace
import unittest

from app.demo.scoring.rules import ConfirmLevel
from app.demo.scoring.scorer import ScoreEvent
from app.demo.scoring.target_highlights import filter_target_events


def make_event(
    time_sec: float,
    *,
    person_id: int | None = None,
    gallery_player_id: int | None = None,
    gallery_img_id: str | None = None,
) -> ScoreEvent:
    return ScoreEvent(
        frame_idx=int(time_sec * 30),
        time_sec=time_sec,
        person_id=person_id,
        confidence=0.72,
        level=ConfirmLevel.MEDIUM,
        trigger="near_rim+made",
        gallery_player_id=gallery_player_id,
        gallery_img_id=gallery_img_id,
    )


class ClipTargetHighlightFilterTest(unittest.TestCase):
    def test_direct_match_does_not_keep_unresolved_reference_window_highlights(self) -> None:
        args = SimpleNamespace(
            person_id=None,
            target_player_id=23,
            target_img_id="000023_demo.jpg",
            reference_segments=[
                {"start_sec": 6.0, "end_sec": 8.2, "player_id": 23, "img_id": "000023_demo.jpg"},
                {"start_sec": 14.0, "end_sec": 15.8, "player_id": 23, "img_id": "000023_demo.jpg"},
                {"start_sec": 41.0, "end_sec": 46.0, "player_id": 23, "img_id": "000023_demo.jpg"},
            ],
        )

        events = [
            make_event(6.8),
            make_event(14.5),
            make_event(42.0, gallery_player_id=23, gallery_img_id="000023_demo.jpg"),
        ]
        filtered = filter_target_events(events, args)

        self.assertEqual([42.0], [event.time_sec for event in filtered])

    def test_rejects_unresolved_event_within_reference_window(self) -> None:
        args = SimpleNamespace(
            person_id=None,
            target_player_id=23,
            target_img_id="000023_demo.jpg",
            reference_segments=[{"start_sec": 40.0, "end_sec": 43.2, "player_id": 23, "img_id": "000023_demo.jpg"}],
        )

        events = [make_event(42.0)]
        filtered = filter_target_events(events, args)

        self.assertEqual([], filtered)

    def test_rejects_unresolved_event_near_reference_window_boundary(self) -> None:
        args = SimpleNamespace(
            person_id=None,
            target_player_id=23,
            target_img_id="000023_demo.jpg",
            reference_segments=[{"start_sec": 40.0, "end_sec": 43.2, "player_id": 23, "img_id": "000023_demo.jpg"}],
        )

        events = [make_event(44.0)]
        filtered = filter_target_events(events, args)

        self.assertEqual([], filtered)

    def test_fallback_rejects_other_player_even_in_reference_window(self) -> None:
        args = SimpleNamespace(
            person_id=None,
            target_player_id=23,
            target_img_id="000023_demo.jpg",
            reference_segments=[{"start_sec": 40.0, "end_sec": 43.2, "player_id": 23, "img_id": "000023_demo.jpg"}],
        )

        events = [make_event(42.0, gallery_player_id=99, gallery_img_id="000099_demo.jpg")]
        filtered = filter_target_events(events, args)

        self.assertEqual([], filtered)

    def test_direct_match_still_rejects_other_player_in_reference_window(self) -> None:
        args = SimpleNamespace(
            person_id=None,
            target_player_id=23,
            target_img_id="000023_demo.jpg",
            reference_segments=[{"start_sec": 40.0, "end_sec": 43.2, "player_id": 23, "img_id": "000023_demo.jpg"}],
        )

        events = [
            make_event(42.0, gallery_player_id=23, gallery_img_id="000023_demo.jpg"),
            make_event(42.1, gallery_player_id=99, gallery_img_id="000099_demo.jpg"),
        ]
        filtered = filter_target_events(events, args)

        self.assertEqual(1, len(filtered))
        self.assertEqual(23, filtered[0].gallery_player_id)

    def test_reference_person_id_is_not_used_across_runs(self) -> None:
        args = SimpleNamespace(
            person_id=None,
            target_player_id=23,
            target_img_id="000023_demo.jpg",
            reference_segments=[
                {
                    "start_sec": 40.0,
                    "end_sec": 43.2,
                    "person_id": 1,
                    "player_id": 23,
                    "img_id": "000023_demo.jpg",
                }
            ],
        )

        events = [make_event(52.0, person_id=1)]
        filtered = filter_target_events(events, args)

        self.assertEqual([], filtered)

    def test_conflicting_gallery_player_id_overrides_reference_image_match(self) -> None:
        target = SimpleNamespace(target_player_id=23, target_img_id="000023_demo.jpg")
        event = make_event(42.0, gallery_player_id=99, gallery_img_id="000023_demo.jpg")

        self.assertEqual([], filter_target_events([event], target))


if __name__ == "__main__":
    unittest.main()
