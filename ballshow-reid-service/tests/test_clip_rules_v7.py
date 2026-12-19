"""规则放宽后的进球确认测试。"""
import unittest

from app.demo.scoring.rules import (
    ConfirmLevel,
    ScoringSignals,
    VoteStrength,
    confirm_score,
)


class ConfirmScoreV7Test(unittest.TestCase):
    """v7 规则放宽：ball_rim_pass 和 near_rim+shoot 提升为 medium。"""

    def test_strict_pass_with_made_is_strong(self) -> None:
        signals = ScoringSignals(
            strict_pass=True,
            made_votes=VoteStrength.STRONG,
        )
        confirmed, level, trigger = confirm_score(signals, fps=30.0)
        self.assertTrue(confirmed)
        self.assertEqual(ConfirmLevel.STRONG, level)
        self.assertIn("strict_pass+made", trigger)

    def test_loose_pass_with_made_is_medium(self) -> None:
        signals = ScoringSignals(
            loose_pass=True,
            made_votes=VoteStrength.MEDIUM,
        )
        confirmed, level, trigger = confirm_score(signals, fps=30.0)
        self.assertTrue(confirmed)
        self.assertEqual(ConfirmLevel.MEDIUM, level)
        self.assertIn("loose_pass+made", trigger)

    def test_near_rim_shoot_no_made_is_medium(self) -> None:
        """v7 新增：near_rim + shoot 无 made → medium（不再要求 made）。"""
        signals = ScoringSignals(
            ball_near_rim=True,
            shoot_votes=VoteStrength.STRONG,
            made_votes=VoteStrength.NONE,
        )
        confirmed, level, trigger = confirm_score(signals, fps=30.0)
        self.assertTrue(confirmed)
        self.assertEqual(ConfirmLevel.MEDIUM, level)
        self.assertIn("near_rim+shoot(no_made)", trigger)

    def test_strict_pass_no_made_is_medium(self) -> None:
        """v7 提升：ball_rim_only(strict_pass) 从 weak → medium。"""
        signals = ScoringSignals(
            strict_pass=True,
            made_votes=VoteStrength.NONE,
        )
        confirmed, level, trigger = confirm_score(signals, fps=30.0)
        self.assertTrue(confirmed)
        self.assertEqual(ConfirmLevel.MEDIUM, level)
        self.assertIn("ball_rim_pass(no_made)", trigger)

    def test_loose_pass_no_made_is_medium(self) -> None:
        """v7 提升：ball_rim_only(loose_pass) 从 weak → medium。"""
        signals = ScoringSignals(
            loose_pass=True,
            made_votes=VoteStrength.NONE,
        )
        confirmed, level, trigger = confirm_score(signals, fps=30.0)
        self.assertTrue(confirmed)
        self.assertEqual(ConfirmLevel.MEDIUM, level)
        self.assertIn("ball_rim_pass(no_made)", trigger)

    def test_made_only_remains_weak(self) -> None:
        signals = ScoringSignals(
            made_votes=VoteStrength.STRONG,
        )
        confirmed, level, trigger = confirm_score(signals, fps=30.0)
        self.assertTrue(confirmed)
        self.assertEqual(ConfirmLevel.WEAK, level)
        self.assertIn("made_only", trigger)

    def test_near_rim_only_is_weak(self) -> None:
        """near_rim 无任何其他信号 → weak。"""
        signals = ScoringSignals(
            ball_near_rim=True,
            shoot_votes=VoteStrength.NONE,
            made_votes=VoteStrength.NONE,
        )
        confirmed, level, trigger = confirm_score(signals, fps=30.0)
        self.assertTrue(confirmed)
        self.assertEqual(ConfirmLevel.WEAK, level)
        self.assertIn("near_rim_only", trigger)

    def test_no_signals_not_confirmed(self) -> None:
        signals = ScoringSignals()
        confirmed, level, trigger = confirm_score(signals, fps=30.0)
        self.assertFalse(confirmed)
        self.assertIsNone(level)

    def test_near_rim_made_is_medium(self) -> None:
        """near_rim + made 仍然是 medium。"""
        signals = ScoringSignals(
            ball_near_rim=True,
            made_votes=VoteStrength.MEDIUM,
        )
        confirmed, level, trigger = confirm_score(signals, fps=30.0)
        self.assertTrue(confirmed)
        self.assertEqual(ConfirmLevel.MEDIUM, level)
        self.assertIn("near_rim+made", trigger)

    def test_medium_events_are_highlight_worthy(self) -> None:
        """确认 medium 事件能进集锦。"""
        from app.demo.scoring.scorer import ScoreEvent

        event = ScoreEvent(
            frame_idx=100,
            time_sec=3.3,
            person_id=None,
            confidence=0.6,
            level=ConfirmLevel.MEDIUM,
            trigger="ball_rim_pass(no_made)",
        )
        self.assertTrue(event.is_highlight_worthy)


if __name__ == "__main__":
    unittest.main()
