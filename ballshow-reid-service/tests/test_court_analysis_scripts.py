import argparse
import importlib.util
import tempfile
import unittest
from pathlib import Path

from app.court.support.annotations import load_shot_annotations_csv


def _load_script_module(name: str, script_path: Path):
    spec = importlib.util.spec_from_file_location(name, script_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load script: {script_path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class CourtAnalysisScriptsTest(unittest.TestCase):
    def test_invoke_parser_defaults_to_v2(self) -> None:
        script = _load_script_module(
            "invoke_court_analyze",
            Path(__file__).resolve().parents[1] / "scripts" / "invoke_court_analyze.py",
        )

        args = script.build_parser().parse_args(["--video", "sample.mp4"])

        self.assertEqual("v2", args.api_version)
        self.assertEqual("auto", args.court_side)
        self.assertEqual("models/bpdv1.pt", args.player_model)

    def test_build_request_url_supports_both_versions(self) -> None:
        script = _load_script_module(
            "invoke_court_analyze",
            Path(__file__).resolve().parents[1] / "scripts" / "invoke_court_analyze.py",
        )

        self.assertEqual(
            "http://localhost:8000/court/analyze-video",
            script.build_request_url("http://localhost:8000", "v1"),
        )
        self.assertEqual(
            "http://localhost:8000/court/analyze-video-v2",
            script.build_request_url("http://localhost:8000", "v2"),
        )

    def test_build_request_params_for_v2_includes_player_model_and_court_side(self) -> None:
        script = _load_script_module(
            "invoke_court_analyze",
            Path(__file__).resolve().parents[1] / "scripts" / "invoke_court_analyze.py",
        )
        args = argparse.Namespace(
            api_version="v2",
            frame_interval=5,
            court_type="indoor",
            court_side="right",
            player_model="models/custom.pt",
            disable_scoring=True,
            calibration_mode="auto",
        )

        params = script.build_request_params(args)

        self.assertEqual(
            {
                "frame_interval": 5,
                "court_type": "indoor",
                "court_side": "right",
                "player_model": "models/custom.pt",
                "enable_scoring": False,
            },
            params,
        )

    def test_build_artifact_paths_use_ascii_safe_names(self) -> None:
        script = _load_script_module(
            "invoke_court_analyze",
            Path(__file__).resolve().parents[1] / "scripts" / "invoke_court_analyze.py",
        )
        output_dir = Path("output/court")
        log_dir = Path("logs/court")

        response_path, log_path = script.build_artifact_paths(
            video_path=Path("困难4.mp4"),
            api_version="v2",
            output_dir=output_dir,
            log_dir=log_dir,
            timestamp="20260326_081520",
        )

        self.assertEqual(output_dir / "court_analysis_v2_20260326_081520.json", response_path)
        self.assertEqual(log_dir / "court_analyze_v2_20260326_081520.log", log_path)

    def test_pick_default_video_falls_back_to_sample_videos(self) -> None:
        script = _load_script_module(
            "check_court_analysis_e2e",
            Path(__file__).resolve().parents[1] / "scripts" / "check_court_analysis_e2e.py",
        )

        with tempfile.TemporaryDirectory() as tmpdir:
            root = Path(tmpdir)
            preferred = root / "output" / "sample2.mp4"
            preferred.parent.mkdir(parents=True, exist_ok=True)
            preferred.write_bytes(b"video")
            fallback = root / "output" / "sample1.mp4"
            fallback.write_bytes(b"video")

            picked = script.pick_default_video(root)

        self.assertEqual(preferred, picked)

    def test_check_e2e_script_exposes_repo_root(self) -> None:
        script = _load_script_module(
            "check_court_analysis_e2e",
            Path(__file__).resolve().parents[1] / "scripts" / "check_court_analysis_e2e.py",
        )

        self.assertTrue((script.REPO_ROOT / "app").exists())

    def test_load_annotations_cleans_mojibake_notes(self) -> None:
        content = (
            "video,shot_id,release_time_sec,release_frame_idx,made,shot_type,notes\n"
            "game.mp4,shot-1,1.5,45,1,2pt,\u951f\u65a4\u62f7\n"
            "game.mp4,shot-2,2.0,60,0,3pt,正常备注\n"
        ).encode("utf-8")

        annotations = load_shot_annotations_csv(content)

        self.assertEqual(2, len(annotations))
        self.assertEqual("", annotations[0].notes)
        self.assertEqual("正常备注", annotations[1].notes)

    def test_annotations_exclude_free_throw_and_replay_from_shotmap(self) -> None:
        content = (
            "video,shot_id,release_time_sec,release_frame_idx,made,shot_type,notes\n"
            "game.mp4,ft-1,1.0,30,1,free_throw,\n"
            "game.mp4,replay-1,1.2,40,1,2pt,回放片段\n"
            "game.mp4,shot-1,1.4,50,1,2pt,正片\n"
        ).encode("utf-8")

        annotations = load_shot_annotations_csv(content)

        self.assertFalse(annotations[0].include_in_shotmap)
        self.assertFalse(annotations[1].include_in_shotmap)
        self.assertTrue(annotations[2].include_in_shotmap)

    def test_annotations_reject_invalid_shot_type_with_clean_message(self) -> None:
        content = (
            "video,shot_id,release_time_sec,release_frame_idx,made,shot_type,notes\n"
            "game.mp4,shot-1,1.5,45,1,dunk,\n"
        ).encode("utf-8")

        with self.assertRaisesRegex(ValueError, "shot_type 非法"):
            load_shot_annotations_csv(content)


if __name__ == "__main__":
    unittest.main()

