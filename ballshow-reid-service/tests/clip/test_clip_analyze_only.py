import tempfile
import unittest
from pathlib import Path
from unittest import mock

from app.clip.scoring_adapter import ScoringResult, process_scoring, run_phase2
from app.demo.scoring.cache import DetectionCache, save_detections
from app.demo.scoring.detector import FrameDetections
from app.demo.scoring.rules import ConfirmLevel
from app.demo.scoring.scorer import ScoreEvent


class ClipAnalyzeOnlyTest(unittest.TestCase):
    def test_process_scoring_analyze_only_runs_phase2_without_render(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            video_path.write_bytes(b"demo")
            cache_path = Path(tmp) / "cache" / "demo_detections.json"
            expected = ScoringResult(
                output_path="",
                duration_sec=0.0,
                segment_count=1,
                events=[],
                cache_path=str(cache_path),
                phase="editing",
            )

            with mock.patch("app.clip.scoring_adapter.make_cache_path", return_value=cache_path), \
                 mock.patch("app.clip.scoring_adapter.run_phase1", return_value=cache_path) as run_phase1, \
                 mock.patch("app.clip.scoring_adapter.run_phase2", return_value=expected) as run_phase2_mock:
                result = process_scoring(
                    video_path,
                    Path(tmp) / "out",
                    {
                        "analyze_only": True,
                        "score_detect_interval": 4,
                        "person_detect_interval": 10,
                    },
                )

            self.assertEqual("editing", result.phase)
            self.assertEqual("", result.output_path)
            self.assertEqual(str(cache_path), result.cache_path)
            self.assertEqual(4, run_phase1.call_args.kwargs["detect_interval"])
            self.assertFalse(run_phase2_mock.call_args.kwargs["render_output"])
            self.assertEqual(10, run_phase2_mock.call_args.kwargs["detect_interval"])

    def test_process_scoring_rejects_detect_only_with_analyze_only(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            video_path.write_bytes(b"demo")

            with self.assertRaisesRegex(ValueError, "detect_only and analyze_only"):
                process_scoring(
                    video_path,
                    Path(tmp) / "out",
                    {"detect_only": True, "analyze_only": True},
                )

    def test_run_phase2_analyze_mode_returns_events_without_rendering(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            video_path.write_bytes(b"demo")
            output_path = Path(tmp) / "out.mp4"
            event = ScoreEvent(
                frame_idx=120,
                time_sec=4.0,
                person_id=7,
                confidence=0.82,
                level=ConfirmLevel.STRONG,
                trigger="strict_pass+made",
            )

            with mock.patch("app.clip.scoring_adapter._load_phase2_events", return_value=[event]), \
                 mock.patch("app.clip.scoring_adapter.detect_motion_hotspots", return_value=[]), \
                 mock.patch("app.clip.scoring_adapter._apply_vlm_review", side_effect=lambda events, _: events), \
                 mock.patch("app.clip.scoring_adapter._apply_action_recognition", side_effect=lambda events, _: events), \
                 mock.patch("app.clip.scoring_adapter.generate_scoring_highlight") as generate:
                result = run_phase2(
                    video_path=str(video_path),
                    cache_path=Path(tmp) / "cache.json",
                    output_path=str(output_path),
                    render_output=False,
                )

            self.assertEqual("editing", result.phase)
            self.assertEqual("", result.output_path)
            self.assertEqual(1, result.segment_count)
            self.assertTrue(result.events[0]["is_highlight"])
            self.assertFalse(output_path.exists())
            generate.assert_not_called()

    def test_run_phase2_skips_replay_when_cache_has_no_scoring_signals(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            video_path.write_bytes(b"demo")
            cache_path = Path(tmp) / "cache.json"
            save_detections(
                cache_path,
                DetectionCache(
                    video=str(video_path),
                    fps=30.0,
                    total_frames=2,
                    frames=[FrameDetections(frame_idx=0), FrameDetections(frame_idx=1)],
                ),
            )

            with mock.patch("app.clip.scoring_adapter._load_phase2_events") as load_events, \
                 mock.patch("app.clip.scoring_adapter.detect_motion_hotspots", return_value=[]), \
                 mock.patch("app.clip.scoring_adapter._apply_vlm_review", side_effect=lambda events, _: events), \
                 mock.patch("app.clip.scoring_adapter._apply_action_recognition", side_effect=lambda events, _: events):
                result = run_phase2(
                    video_path=str(video_path),
                    cache_path=cache_path,
                    output_path=str(Path(tmp) / "out.mp4"),
                    render_output=False,
                )

            self.assertEqual("editing", result.phase)
            self.assertEqual([], result.events)
            load_events.assert_not_called()


if __name__ == "__main__":
    unittest.main()
