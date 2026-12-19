from types import SimpleNamespace
import unittest

from app.demo.scoring.identity import GalleryIdentity
from app.demo.scoring.scorer import ScoringContext


def make_track(track_id: int, x1: float, y1: float, x2: float, y2: float, age: int = 4):
    return SimpleNamespace(
        track_id=track_id,
        x1=x1,
        y1=y1,
        x2=x2,
        y2=y2,
        age=age,
    )


class ClipTargetScorerTest(unittest.TestCase):
    def test_attribute_uses_track_history_when_target_is_missing_in_current_frame(self) -> None:
        context = ScoringContext(fps=30, target_player_id=23)
        context._ball_history = [
            (186, 108.0, 84.0),
            (190, 110.0, 86.0),
            (194, 112.0, 88.0),
            (198, 114.0, 90.0),
        ]
        context._track_history = [
            SimpleNamespace(
                frame_idx=186,
                person_id=11,
                x1=82.0,
                y1=20.0,
                x2=142.0,
                y2=174.0,
                age=5,
                matches_target=True,
            ),
            SimpleNamespace(
                frame_idx=190,
                person_id=11,
                x1=84.0,
                y1=22.0,
                x2=144.0,
                y2=176.0,
                age=6,
                matches_target=True,
            ),
            SimpleNamespace(
                frame_idx=194,
                person_id=22,
                x1=176.0,
                y1=30.0,
                x2=236.0,
                y2=182.0,
                age=6,
                matches_target=False,
            ),
        ]

        other_track = make_track(2, 176, 30, 236, 182)

        def identity_lookup(person_id: int | None):
            if person_id == 11:
                return GalleryIdentity(img_id="000023_demo.jpg", player_id=23, score=0.93)
            if person_id == 22:
                return GalleryIdentity(img_id="000099_demo.jpg", player_id=99, score=0.94)
            return None

        scorer = context._attribute_scorer(
            204,
            {2: 22},
            [other_track],
            identity_lookup,
        )

        self.assertEqual(11, scorer)

    def test_attribute_rejects_target_when_only_other_player_has_recent_ball_evidence(self) -> None:
        context = ScoringContext(fps=30, target_player_id=23)
        context._ball_history = [
            (282, 108.0, 84.0),
            (285, 110.0, 86.0),
            (288, 111.0, 88.0),
            (289, 112.0, 89.0),
            (294, 196.0, 88.0),
            (296, 198.0, 90.0),
        ]

        target_track = make_track(1, 80, 22, 140, 174)
        other_track = make_track(2, 180, 28, 238, 182)

        def identity_lookup(person_id: int | None):
            if person_id == 11:
                return GalleryIdentity(img_id="000023_demo.jpg", player_id=23, score=0.93)
            if person_id == 22:
                return GalleryIdentity(img_id="000099_demo.jpg", player_id=99, score=0.94)
            return None

        scorer = context._attribute_scorer(
            300,
            {1: 11, 2: 22},
            [target_track, other_track],
            identity_lookup,
        )

        self.assertIsNone(scorer)

    def test_attribute_prefers_upper_body_holder_over_feet_nearest(self) -> None:
        context = ScoringContext(fps=30)
        context._ball_history = [
            (88, 49.0, 41.0),
            (89, 51.0, 43.0),
            (90, 52.0, 44.0),
        ]

        shooter = make_track(1, 20, 0, 80, 160)
        defender = make_track(2, 25, -120, 85, 40)
        scorer = context._attribute_scorer(
            91,
            {1: 101, 2: 202},
            [shooter, defender],
        )

        self.assertEqual(101, scorer)

    def test_attribute_rejects_target_when_two_players_are_near_ball(self) -> None:
        context = ScoringContext(fps=30, target_player_id=23)
        context._ball_history = [
            (148, 106.0, 83.0),
            (149, 108.0, 84.0),
            (150, 109.0, 86.0),
        ]

        target_track = make_track(1, 78, 20, 138, 170)
        other_track = make_track(2, 88, 18, 148, 168)

        def identity_lookup(person_id: int | None):
            if person_id == 11:
                return GalleryIdentity(img_id="000023_demo.jpg", player_id=23, score=0.91)
            if person_id == 22:
                return GalleryIdentity(img_id="000099_demo.jpg", player_id=99, score=0.95)
            return None

        scorer = context._attribute_scorer(
            151,
            {1: 11, 2: 22},
            [target_track, other_track],
            identity_lookup,
        )

        self.assertIsNone(scorer)

    def test_attribute_returns_none_when_target_is_not_near_ball(self) -> None:
        context = ScoringContext(fps=30, target_player_id=23)
        context._ball_history = [
            (208, 186.0, 110.0),
            (209, 188.0, 112.0),
            (210, 190.0, 114.0),
        ]

        target_track = make_track(1, 20, 10, 80, 170)
        scorer_track = make_track(2, 160, 30, 220, 180)

        def identity_lookup(person_id: int | None):
            if person_id == 11:
                return GalleryIdentity(img_id="000023_demo.jpg", player_id=23, score=0.91)
            if person_id == 22:
                return GalleryIdentity(img_id="000099_demo.jpg", player_id=99, score=0.95)
            return None

        scorer = context._attribute_scorer(
            211,
            {1: 11, 2: 22},
            [target_track, scorer_track],
            identity_lookup,
        )

        self.assertIsNone(scorer)


if __name__ == "__main__":
    unittest.main()
