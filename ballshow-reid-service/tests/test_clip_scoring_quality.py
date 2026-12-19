import unittest

from app.clip.selection.fallback_quality import assess_motion_fallback_event, select_motion_fallback_events
from app.demo.scoring.rules import ConfirmLevel
from app.demo.scoring.scorer import ScoreEvent


def _make_event(time_sec: float, confidence: float, trigger: str) -> ScoreEvent:
    return ScoreEvent(
        frame_idx=int(time_sec * 30),
        time_sec=time_sec,
        person_id=None,
        confidence=confidence,
        level=ConfirmLevel.WEAK,
        trigger=trigger,
    )


class ClipScoringQualityTest(unittest.TestCase):
    def test_hard_negative_motion_fallback_is_rejected(self) -> None:
        candidate = assess_motion_fallback_event(
            _make_event(
                4.0,
                0.12,
                "vlm_demoted(motion_fallback(score=8.0,vert=0.20)|action=手机屏幕显示拍摄界面)",
            ),
        )

        self.assertTrue(candidate.rejected)
        self.assertEqual("hard_negative", candidate.reason)

    def test_scoring_action_outranks_dribble_preparation(self) -> None:
        scoring = _make_event(
            8.0,
            0.22,
            "vlm_confirmed(motion_fallback(score=10.0,vert=1.10)|action=球员突破后上篮终结)",
        )
        dribble = _make_event(
            6.0,
            0.24,
            "vlm_demoted(motion_fallback(score=11.0,vert=0.18)|action=球员运球推进，准备进攻，尚未出手)",
        )

        scoring_score = assess_motion_fallback_event(scoring).quality_score
        dribble_score = assess_motion_fallback_event(dribble).quality_score

        self.assertGreater(scoring_score, dribble_score)

    def test_demoted_non_scoring_candidate_cannot_reach_preferred_threshold(self) -> None:
        candidate = assess_motion_fallback_event(
            _make_event(
                9.0,
                0.25,
                "vlm_demoted(motion_fallback(score=18.0,vert=1.60)|action=球员在运球，准备进攻，尚未出手投篮)",
            ),
        )

        self.assertFalse(candidate.rejected)
        self.assertLess(candidate.quality_score, 0.42)
        self.assertIn("demoted_non_scoring_cap", candidate.reason)

    def test_select_motion_fallback_events_filters_screen_noise(self) -> None:
        selected = select_motion_fallback_events([
            _make_event(
                3.0,
                0.15,
                "vlm_demoted(motion_fallback(score=7.0,vert=0.10)|action=手机屏幕显示拍摄界面)",
            ),
            _make_event(
                9.0,
                0.2,
                "vlm_confirmed(motion_fallback(score=10.0,vert=0.90)|action=球员突破到篮下完成上篮)",
            ),
        ], 2)

        self.assertEqual(1, len(selected))
        self.assertIn("上篮", selected[0].trigger)

    def test_keepalive_mode_returns_only_best_non_rejected_event(self) -> None:
        selected = select_motion_fallback_events([
            _make_event(
                5.0,
                0.09,
                "vlm_demoted(motion_fallback(score=8.0,vert=0.12)|action=球员运球推进，准备进攻)",
            ),
            _make_event(
                11.0,
                0.08,
                "vlm_demoted(motion_fallback(score=6.0,vert=0.08)|action=球员持球观察，尚未出手)",
            ),
        ], 3)

        self.assertEqual(1, len(selected))
        self.assertIn("motion_fallback", selected[0].trigger)


if __name__ == "__main__":
    unittest.main()
