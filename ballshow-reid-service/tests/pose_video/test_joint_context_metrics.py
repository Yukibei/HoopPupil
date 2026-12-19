import unittest

from app.pose.video.support.joint_context_metrics import summarize_detector_signals
from joint_context_test_support import make_cue


class JointContextMetricsTest(unittest.TestCase):
    def test_metrics_should_capture_release_finish_and_rim_trend(self) -> None:
        cues = [
            make_cue(0, release=0.10, control=0.62, rim=0.10, rim_visible=True),
            make_cue(1, release=0.60, control=0.70, rim=0.22, rim_visible=True),
            make_cue(2, release=0.72, control=0.68, rim=0.54, rim_visible=True),
            make_cue(3, release=0.66, control=0.44, rim=0.78, rim_visible=True),
            make_cue(4, release=0.18, control=0.20, rim=0.18, ball_visible=False, rim_visible=False),
        ]

        metrics = summarize_detector_signals(cues)

        self.assertAlmostEqual(0.8, metrics.ball_visible_ratio)
        self.assertAlmostEqual(0.8, metrics.rim_visible_ratio)
        self.assertAlmostEqual(0.6, metrics.release_ratio)
        self.assertAlmostEqual(0.4, metrics.rim_ratio)
        self.assertAlmostEqual(0.2, metrics.finish_ratio)
        self.assertAlmostEqual(1.0, metrics.toward_rim_ratio)
        self.assertAlmostEqual(1.0, metrics.rim_reliability)


if __name__ == "__main__":
    unittest.main()
