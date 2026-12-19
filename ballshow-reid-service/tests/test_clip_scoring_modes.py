import tempfile
import unittest
from pathlib import Path
from unittest import mock

import cv2
import numpy as np

from app.clip.highlight_fallback import MotionHotspot
from app.clip.scoring_adapter import ScoringResult, process_scoring
from app.demo.scoring.rules import ConfirmLevel
from app.demo.scoring.scorer import ScoreEvent
from app.demo.scoring.cache import load_detections


class ClipScoringModesTest(unittest.TestCase):
    def test_process_scoring_detect_only_runs_phase1_only(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            video_path.write_bytes(b"demo")
            cache_path = Path(tmp) / "cache" / "demo_detections.json"

            with mock.patch("app.clip.scoring_adapter.make_cache_path", return_value=cache_path), \
                 mock.patch("app.clip.scoring_adapter.run_phase1", return_value=cache_path) as run_phase1, \
                 mock.patch("app.clip.scoring_adapter.run_phase2") as run_phase2:
                result = process_scoring(video_path, Path(tmp) / "out", {"detect_only": True})

            self.assertEqual("detecting", result.phase)
            self.assertEqual(str(cache_path), result.cache_path)
            self.assertEqual("", result.output_path)
            run_phase1.assert_called_once()
            run_phase2.assert_not_called()

    def test_process_scoring_skip_detect_requires_existing_cache(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            video_path.write_bytes(b"demo")
            cache_path = Path(tmp) / "cache" / "missing.json"

            with mock.patch("app.clip.scoring_adapter.make_cache_path", return_value=cache_path):
                with self.assertRaisesRegex(ValueError, "Cache file does not exist"):
                    process_scoring(video_path, Path(tmp) / "out", {"skip_detect": True})

    def test_process_scoring_reuses_existing_cache_for_phase2(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            video_path.write_bytes(b"demo")
            cache_path = Path(tmp) / "cache" / "existing.json"
            cache_path.parent.mkdir(parents=True, exist_ok=True)
            cache_path.write_text("{}", encoding="utf-8")
            output_path = Path(tmp) / "out" / "demo_scoring_highlight.mp4"

            phase2_result = ScoringResult(
                output_path=str(output_path),
                duration_sec=12.5,
                segment_count=2,
                events=[],
                cache_path=str(cache_path),
                phase="done",
            )

            with mock.patch("app.clip.scoring_adapter.make_cache_path", return_value=cache_path), \
                 mock.patch("app.clip.scoring_adapter.run_phase1") as run_phase1, \
                 mock.patch("app.clip.scoring_adapter.run_phase2", return_value=phase2_result) as run_phase2:
                result = process_scoring(video_path, Path(tmp) / "out", {})

            self.assertEqual(str(output_path), result.output_path)
            self.assertEqual(str(cache_path), result.cache_path)
            run_phase1.assert_not_called()
            run_phase2.assert_called_once()

    def test_process_scoring_passes_score_detect_interval_to_phase1(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            video_path.write_bytes(b"demo")
            cache_path = Path(tmp) / "cache" / "demo_detections.json"

            with mock.patch("app.clip.scoring_adapter.make_cache_path", return_value=cache_path), \
                 mock.patch("app.clip.scoring_adapter.run_phase1", return_value=cache_path) as run_phase1, \
                 mock.patch("app.clip.scoring_adapter.run_phase2") as run_phase2:
                process_scoring(
                    video_path,
                    Path(tmp) / "out",
                    {"detect_only": True, "score_detect_interval": 4, "detect_interval": 30},
                )

            self.assertEqual(4, run_phase1.call_args.kwargs["detect_interval"])
            run_phase2.assert_not_called()

    def test_process_scoring_cache_key_uses_score_detect_interval(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            video_path.write_bytes(b"demo")
            cache_path = Path(tmp) / "cache" / "demo_d30_detections.json"

            with mock.patch("app.clip.scoring_adapter.make_cache_path", return_value=cache_path) as make_cache, \
                 mock.patch("app.clip.scoring_adapter.run_phase1", return_value=cache_path), \
                 mock.patch("app.clip.scoring_adapter.run_phase2"):
                process_scoring(
                    video_path,
                    Path(tmp) / "out",
                    {"detect_only": True, "score_detect_interval": 4, "detect_interval": 30},
                )

            self.assertEqual(4, make_cache.call_args.kwargs["detect_interval"])

    def test_process_scoring_passes_person_detect_interval_to_phase2(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            video_path.write_bytes(b"demo")
            cache_path = Path(tmp) / "cache" / "existing.json"
            cache_path.parent.mkdir(parents=True, exist_ok=True)
            cache_path.write_text("{}", encoding="utf-8")
            phase2_result = ScoringResult(
                output_path="",
                duration_sec=0.0,
                segment_count=0,
                events=[],
                cache_path=str(cache_path),
                phase="scoring",
            )

            with mock.patch("app.clip.scoring_adapter.make_cache_path", return_value=cache_path), \
                 mock.patch("app.clip.scoring_adapter.run_phase1") as run_phase1, \
                 mock.patch("app.clip.scoring_adapter.run_phase2", return_value=phase2_result) as run_phase2:
                process_scoring(
                    video_path,
                    Path(tmp) / "out",
                    {"score_detect_interval": 4, "person_detect_interval": 10, "detect_interval": 30},
                )

            run_phase1.assert_not_called()
            self.assertEqual(10, run_phase2.call_args.kwargs["detect_interval"])

    def test_run_phase1_falls_back_to_empty_cache_when_detector_import_missing(self) -> None:
        from app.clip.scoring_adapter import run_phase1

        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            self._write_demo_video(video_path, frame_count=4)

            with mock.patch(
                "app.clip.scoring_adapter.BasketballDetector",
                side_effect=ModuleNotFoundError("No module named 'inference'"),
            ):
                cache_path = run_phase1(
                    video_path=str(video_path),
                    cache_dir=str(Path(tmp) / "cache"),
                    rf_api_key="demo-key",
                    detect_interval=2,
                )

            cache = load_detections(cache_path)
            self.assertEqual(4, cache.total_frames)
            self.assertEqual(4, len(cache.frames))
            self.assertTrue(all(not frame.balls and not frame.rims for frame in cache.frames))

    def test_run_phase1_falls_back_to_empty_cache_when_api_key_missing(self) -> None:
        from app.clip.scoring_adapter import run_phase1

        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            self._write_demo_video(video_path, frame_count=3)

            with mock.patch("app.clip.scoring_adapter.os.getenv", return_value=""):
                cache_path = run_phase1(
                    video_path=str(video_path),
                    cache_dir=str(Path(tmp) / "cache"),
                    rf_api_key=None,
                    detect_interval=1,
                )

            cache = load_detections(cache_path)
            self.assertEqual(3, cache.total_frames)
            self.assertEqual(3, len(cache.frames))
            self.assertTrue(all(not frame.has_ball and not frame.has_rim for frame in cache.frames))

    def test_run_phase2_renders_highlight_from_motion_fallback_when_cli_outputs_nothing(self) -> None:
        from app.clip.scoring_adapter import run_phase2

        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            self._write_demo_video(video_path, frame_count=12)
            output_path = Path(tmp) / "out.mp4"
            cache_path = Path(tmp) / "cache.json"

            hotspot = MotionHotspot(
                time_sec=0.6,
                motion_score=12.0,
                vertical_change=0.8,
                start_sec=0.1,
                end_sec=1.1,
            )

            def fake_generate(**kwargs):
                Path(kwargs["output_path"]).write_bytes(b"highlight")
                return mock.Mock(output_path=kwargs["output_path"], total_duration_sec=3.0, segment_count=1)

            with mock.patch("app.clip.scoring_adapter._load_phase2_events", return_value=[]), \
                 mock.patch("app.clip.scoring_adapter.detect_motion_hotspots", return_value=[hotspot]), \
                 mock.patch("app.clip.scoring_adapter._apply_vlm_review", side_effect=lambda events, _: events), \
                 mock.patch("app.clip.scoring_adapter._apply_action_recognition", side_effect=lambda events, _: events), \
                 mock.patch("app.clip.scoring_adapter.generate_scoring_highlight", side_effect=fake_generate) as generate, \
                 mock.patch("app.clip.scoring_adapter._read_video_duration", return_value=3.0):
                result = run_phase2(
                    video_path=str(video_path),
                    cache_path=cache_path,
                    output_path=str(output_path),
                    clip_count=3,
                )

            self.assertEqual("done", result.phase)
            self.assertEqual(str(output_path), result.output_path)
            self.assertTrue(output_path.exists())
            self.assertEqual(1, result.segment_count)
            self.assertTrue(any(event["is_highlight"] for event in result.events))
            generate.assert_called_once()

    def test_run_phase2_preserves_motion_fallback_when_vlm_demotes_all(self) -> None:
        from app.clip.scoring_adapter import run_phase2

        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            self._write_demo_video(video_path, frame_count=12)
            output_path = Path(tmp) / "out.mp4"
            cache_path = Path(tmp) / "cache.json"

            hotspot = MotionHotspot(
                time_sec=0.9,
                motion_score=10.0,
                vertical_change=0.6,
                start_sec=0.2,
                end_sec=1.4,
            )

            def fake_demote(events, _video_path):
                event = events[0]
                return [ScoreEvent(
                    frame_idx=event.frame_idx,
                    time_sec=event.time_sec,
                    person_id=event.person_id,
                    confidence=0.08,
                    level=ConfirmLevel.WEAK,
                    trigger=f"vlm_demoted({event.trigger})",
                )]

            def fake_generate(**kwargs):
                Path(kwargs["output_path"]).write_bytes(b"highlight")
                return mock.Mock(output_path=kwargs["output_path"], total_duration_sec=2.8, segment_count=1)

            with mock.patch("app.clip.scoring_adapter._load_phase2_events", return_value=[]), \
                 mock.patch("app.clip.scoring_adapter.detect_motion_hotspots", return_value=[hotspot]), \
                 mock.patch("app.clip.scoring_adapter._apply_vlm_review", side_effect=fake_demote), \
                 mock.patch("app.clip.scoring_adapter._apply_action_recognition", side_effect=lambda events, _: events), \
                 mock.patch("app.clip.scoring_adapter.generate_scoring_highlight", side_effect=fake_generate), \
                 mock.patch("app.clip.scoring_adapter._read_video_duration", return_value=2.8):
                result = run_phase2(
                    video_path=str(video_path),
                    cache_path=cache_path,
                    output_path=str(output_path),
                    clip_count=3,
                )

            self.assertEqual("done", result.phase)
            self.assertEqual(1, result.segment_count)
            self.assertTrue(any(event["is_highlight"] for event in result.events))
            self.assertIn("motion_fallback", result.events[0]["trigger"])

    def test_run_phase2_personal_mode_keeps_only_target_player_events(self) -> None:
        from app.clip.scoring_adapter import run_phase2

        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            self._write_demo_video(video_path, frame_count=12)
            output_path = Path(tmp) / "target.mp4"
            cache_path = Path(tmp) / "cache.json"
            target_event = ScoreEvent(
                frame_idx=150,
                time_sec=5.0,
                person_id=7,
                confidence=0.88,
                level=ConfirmLevel.STRONG,
                trigger="strict_pass+made",
                gallery_player_id=23,
                gallery_img_id="000023_demo.jpg",
            )
            other_event = ScoreEvent(
                frame_idx=210,
                time_sec=7.0,
                person_id=9,
                confidence=0.83,
                level=ConfirmLevel.STRONG,
                trigger="strict_pass+made",
                gallery_player_id=99,
                gallery_img_id="000099_demo.jpg",
            )

            def fake_generate(**kwargs):
                Path(kwargs["output_path"]).write_bytes(b"highlight")
                return mock.Mock(output_path=kwargs["output_path"], total_duration_sec=3.4, segment_count=1)

            with mock.patch("app.clip.scoring_adapter._load_phase2_events", return_value=[other_event, target_event]), \
                 mock.patch("app.clip.scoring_adapter.detect_motion_hotspots") as detect_motion_hotspots, \
                 mock.patch("app.clip.scoring_adapter._apply_vlm_review", side_effect=lambda events, _: events), \
                 mock.patch("app.clip.scoring_adapter._apply_action_recognition", side_effect=lambda events, _: events), \
                 mock.patch("app.clip.scoring_adapter.generate_scoring_highlight", side_effect=fake_generate):
                result = run_phase2(
                    video_path=str(video_path),
                    cache_path=cache_path,
                    output_path=str(output_path),
                    clip_count=3,
                    target_player_id=23,
                    personal_highlight_only=True,
                )

            self.assertEqual("done", result.phase)
            self.assertEqual(1, result.segment_count)
            self.assertEqual(1, len(result.events))
            self.assertEqual(23, result.events[0]["gallery_player_id"])
            self.assertTrue(result.events[0]["is_highlight"])
            detect_motion_hotspots.assert_not_called()

    def test_run_phase2_personal_mode_skips_global_motion_fallback(self) -> None:
        from app.clip.scoring_adapter import run_phase2

        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            self._write_demo_video(video_path, frame_count=12)
            output_path = Path(tmp) / "target-empty.mp4"
            cache_path = Path(tmp) / "cache.json"
            other_event = ScoreEvent(
                frame_idx=210,
                time_sec=7.0,
                person_id=9,
                confidence=0.83,
                level=ConfirmLevel.STRONG,
                trigger="strict_pass+made",
                gallery_player_id=99,
                gallery_img_id="000099_demo.jpg",
            )
            hotspot = MotionHotspot(
                time_sec=0.9,
                motion_score=10.0,
                vertical_change=0.6,
                start_sec=0.2,
                end_sec=1.4,
            )

            with mock.patch("app.clip.scoring_adapter._load_phase2_events", return_value=[other_event]), \
                 mock.patch("app.clip.scoring_adapter.detect_motion_hotspots", return_value=[hotspot]) as detect_motion_hotspots, \
                 mock.patch("app.clip.scoring_adapter._apply_vlm_review", side_effect=lambda events, _: events), \
                 mock.patch("app.clip.scoring_adapter._apply_action_recognition", side_effect=lambda events, _: events), \
                 mock.patch("app.clip.scoring_adapter.generate_scoring_highlight") as generate_scoring_highlight:
                result = run_phase2(
                    video_path=str(video_path),
                    cache_path=cache_path,
                    output_path=str(output_path),
                    clip_count=3,
                    target_player_id=23,
                    personal_highlight_only=True,
                )

            self.assertEqual("scoring", result.phase)
            self.assertEqual("", result.output_path)
            self.assertEqual(0, result.segment_count)
            self.assertEqual([], result.events)
            detect_motion_hotspots.assert_not_called()
            generate_scoring_highlight.assert_not_called()

    def test_run_phase2_personal_mode_disables_motion_fallback_even_with_reference_windows(self) -> None:
        from app.clip.scoring_adapter import run_phase2

        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            self._write_demo_video(video_path, frame_count=12)
            output_path = Path(tmp) / "target-window-fallback.mp4"
            cache_path = Path(tmp) / "cache.json"
            hotspot = MotionHotspot(
                time_sec=0.9,
                motion_score=10.0,
                vertical_change=0.6,
                start_sec=0.2,
                end_sec=1.4,
            )

            def fake_generate(**kwargs):
                Path(kwargs["output_path"]).write_bytes(b"highlight")
                return mock.Mock(output_path=kwargs["output_path"], total_duration_sec=2.8, segment_count=1)

            with mock.patch("app.clip.scoring_adapter._load_phase2_events", return_value=[]), \
                 mock.patch("app.clip.scoring_adapter.detect_motion_hotspots", return_value=[hotspot]) as detect_motion_hotspots, \
                 mock.patch("app.clip.scoring_adapter._apply_vlm_review", side_effect=lambda events, _: events), \
                 mock.patch("app.clip.scoring_adapter._apply_action_recognition", side_effect=lambda events, _: events), \
                 mock.patch("app.clip.scoring_adapter.generate_scoring_highlight", side_effect=fake_generate), \
                 mock.patch("app.clip.scoring_adapter._read_video_duration", return_value=2.8):
                result = run_phase2(
                    video_path=str(video_path),
                    cache_path=cache_path,
                    output_path=str(output_path),
                    clip_count=3,
                    target_player_id=23,
                    target_img_id="000023_demo.jpg",
                    personal_highlight_only=True,
                    reference_segments=[
                        {"start_sec": 0.0, "end_sec": 1.2, "player_id": 23, "img_id": "000023_demo.jpg"},
                    ],
                )

            self.assertEqual("scoring", result.phase)
            self.assertEqual(0, result.segment_count)
            self.assertEqual([], result.events)
            self.assertFalse(output_path.exists())
            detect_motion_hotspots.assert_not_called()

    @staticmethod
    def _write_demo_video(video_path: Path, frame_count: int) -> None:
        writer = cv2.VideoWriter(
            str(video_path),
            cv2.VideoWriter_fourcc(*"mp4v"),
            10.0,
            (64, 64),
        )
        try:
            for idx in range(frame_count):
                frame = np.full((64, 64, 3), idx * 20, dtype=np.uint8)
                writer.write(frame)
        finally:
            writer.release()


if __name__ == "__main__":
    unittest.main()
