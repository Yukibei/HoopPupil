import unittest
from pathlib import Path

from app.pose.video.joint_context import JointContextAnalyzer, _DetectorCue
from app.pose.video.joint_types import PoseSampleFrame
from joint_context_test_support import make_cue, make_pose_samples, make_tail_finish_pose_samples


class JointContextScoringTest(unittest.TestCase):
    def _run_analyze(
        self,
        *,
        detector_cues: list[_DetectorCue],
        pose_action: str,
        pose_score: float,
        pose_vote_map: dict[str, float],
        pose_samples: list[PoseSampleFrame] | None = None,
    ):
        analyzer = JointContextAnalyzer()
        analyzer._collect_detector_cues = lambda *_args, **_kwargs: detector_cues
        pose_samples = pose_samples or make_pose_samples(max(6, len(detector_cues) or 6))
        return analyzer.analyze(
            video_path=Path("demo.mp4"),
            pose_samples=pose_samples,
            pose_action=pose_action,
            pose_score=pose_score,
            pose_vote_map=pose_vote_map,
            total_frames=36,
        )

    def test_short_layup_release_should_beat_dribble_prior(self) -> None:
        analyzer = JointContextAnalyzer()
        detector_cues = [
            make_cue(0, release=0.18, control=0.72, rim=0.0),
            make_cue(1, release=0.24, control=0.74, rim=0.0),
            make_cue(2, release=0.32, control=0.78, rim=0.0),
            make_cue(3, release=0.58, control=0.76, rim=0.0),
            make_cue(4, release=0.62, control=0.77, rim=0.22, rim_visible=True),
            make_cue(5, release=0.66, control=0.79, rim=0.29, rim_visible=True),
            make_cue(6, release=0.73, control=0.74, rim=0.34, rim_visible=True),
            make_cue(7, release=0.41, control=0.48, rim=0.18, rim_visible=True),
            make_cue(8, release=0.20, control=0.24, rim=0.0, ball_visible=False),
            make_cue(9, release=0.12, control=0.16, rim=0.0, ball_visible=False),
        ]

        candidates = analyzer._score_candidates(
            pose_samples=make_pose_samples(10),
            pose_action="dribble",
            pose_score=64.0,
            pose_vote_map={
                "dribble": 0.64,
                "layup": 0.36,
                "shoot": 0.28,
                "pass": 0.20,
                "defend": 0.12,
            },
            detector_cues=detector_cues,
        )

        self.assertEqual("layup", candidates[0].action_type)
        self.assertGreater(candidates[0].score, candidates[1].score)

    def test_clear_dribble_window_should_stay_dribble(self) -> None:
        analyzer = JointContextAnalyzer()
        detector_cues = [
            make_cue(0, release=0.08, control=0.78),
            make_cue(1, release=0.10, control=0.81),
            make_cue(2, release=0.12, control=0.80),
            make_cue(3, release=0.09, control=0.77),
            make_cue(4, release=0.11, control=0.79),
            make_cue(5, release=0.10, control=0.76),
            make_cue(6, release=0.13, control=0.78),
            make_cue(7, release=0.09, control=0.75),
        ]

        candidates = analyzer._score_candidates(
            pose_samples=make_pose_samples(8),
            pose_action="dribble",
            pose_score=71.0,
            pose_vote_map={
                "dribble": 0.71,
                "layup": 0.18,
                "shoot": 0.12,
                "pass": 0.16,
                "defend": 0.14,
            },
            detector_cues=detector_cues,
        )

        self.assertEqual("dribble", candidates[0].action_type)

    def test_pose_only_tail_finish_should_promote_layup_over_dribble(self) -> None:
        pose_samples = make_tail_finish_pose_samples()

        result = self._run_analyze(
            detector_cues=[],
            pose_action="dribble",
            pose_score=63.0,
            pose_vote_map={
                "dribble": 0.63,
                "layup": 0.34,
                "shoot": 0.29,
                "pass": 0.21,
            },
            pose_samples=pose_samples,
        )

        self.assertEqual("layup", result.final_action_type)
        self.assertEqual("pose-only", result.action_candidates[0].source)
        self.assertGreater(result.action_candidates[0].score, result.action_candidates[1].score)

    def test_blank_detector_cues_should_fallback_to_pose_only_finish(self) -> None:
        pose_samples = make_tail_finish_pose_samples()
        detector_cues = [
            make_cue(
                index,
                release=0.0,
                control=0.0,
                rim=0.0,
                pass_score=0.0,
                ball_visible=False,
                rim_visible=False,
            )
            for index in range(6)
        ]

        result = self._run_analyze(
            detector_cues=detector_cues,
            pose_action="dribble",
            pose_score=63.0,
            pose_vote_map={
                "dribble": 0.63,
                "layup": 0.34,
                "shoot": 0.29,
                "pass": 0.21,
            },
            pose_samples=pose_samples,
        )

        self.assertEqual("layup", result.final_action_type)
        self.assertEqual("pose-only", result.action_candidates[0].source)
        self.assertFalse(result.joint_evidence.detector_enabled)

    def test_pose_only_tail_layup_should_override_shoot_prior(self) -> None:
        pose_samples = make_tail_finish_pose_samples()

        result = self._run_analyze(
            detector_cues=[],
            pose_action="shoot",
            pose_score=70.7,
            pose_vote_map={
                "shoot": 0.707,
                "layup": 0.534,
                "dribble": 0.24,
                "pass": 0.18,
            },
            pose_samples=pose_samples,
        )

        self.assertEqual("layup", result.final_action_type)
        self.assertEqual("pose-only", result.action_candidates[0].source)
        self.assertGreater(result.action_candidates[0].score, result.action_candidates[1].score)

    def test_pose_only_result_should_mark_low_confidence_and_keep_second_choice(self) -> None:
        result = self._run_analyze(
            detector_cues=[],
            pose_action="pass",
            pose_score=58.0,
            pose_vote_map={
                "pass": 0.58,
                "layup": 0.54,
                "shoot": 0.29,
                "dribble": 0.22,
            },
        )

        evidence = result.joint_evidence
        self.assertEqual("low", evidence.confidence_level)
        self.assertTrue(evidence.is_uncertain)
        self.assertTrue(evidence.uncertain_reason)
        self.assertIsNotNone(evidence.secondary_candidate)
        self.assertEqual("layup", evidence.secondary_candidate.action_type)
        self.assertAlmostEqual(4.0, evidence.top_gap, places=1)

    def test_weak_layup_evidence_should_be_marked_uncertain(self) -> None:
        detector_cues = [
            make_cue(0, release=0.30, control=0.58, pass_score=0.62),
            make_cue(1, release=0.34, control=0.57, pass_score=0.62),
            make_cue(2, release=0.36, control=0.56, pass_score=0.58),
            make_cue(3, release=0.40, control=0.54, pass_score=0.55),
            make_cue(4, release=0.44, control=0.53, pass_score=0.52),
            make_cue(5, release=0.38, control=0.50, pass_score=0.48),
        ]

        result = self._run_analyze(
            detector_cues=detector_cues,
            pose_action="layup",
            pose_score=56.0,
            pose_vote_map={
                "layup": 0.56,
                "pass": 0.58,
                "shoot": 0.36,
                "dribble": 0.20,
            },
        )

        evidence = result.joint_evidence
        self.assertTrue(evidence.is_uncertain)
        self.assertEqual("low", evidence.confidence_level)
        self.assertLess(evidence.top_gap, 8.0)
        self.assertGreaterEqual(len(evidence.missing_evidence), 2)

    def test_clear_layup_finish_should_raise_confidence_and_primary_evidence(self) -> None:
        detector_cues = [
            make_cue(0, release=0.18, control=0.72, rim=0.00, pass_score=0.08),
            make_cue(1, release=0.24, control=0.75, rim=0.00, pass_score=0.05),
            make_cue(2, release=0.36, control=0.78, rim=0.12, pass_score=0.04, rim_visible=True),
            make_cue(3, release=0.58, control=0.77, rim=0.28, pass_score=0.03, rim_visible=True),
            make_cue(4, release=0.66, control=0.76, rim=0.48, pass_score=0.02, rim_visible=True),
            make_cue(5, release=0.71, control=0.72, rim=0.67, pass_score=0.02, rim_visible=True),
            make_cue(6, release=0.74, control=0.61, rim=0.78, pass_score=0.01, rim_visible=True),
            make_cue(7, release=0.60, control=0.42, rim=0.82, pass_score=0.01, rim_visible=True),
            make_cue(8, release=0.36, control=0.24, rim=0.54, pass_score=0.00, rim_visible=True),
        ]

        result = self._run_analyze(
            detector_cues=detector_cues,
            pose_action="pass",
            pose_score=62.0,
            pose_vote_map={
                "pass": 0.62,
                "layup": 0.48,
                "shoot": 0.42,
                "dribble": 0.18,
            },
        )

        evidence = result.joint_evidence
        self.assertEqual("layup", result.final_action_type)
        self.assertIn(evidence.confidence_level, {"medium", "high"})
        self.assertFalse(evidence.is_uncertain)
        self.assertGreater(evidence.top_gap, 8.0)
        self.assertGreaterEqual(len(evidence.primary_evidence), 2)


if __name__ == "__main__":
    unittest.main()
