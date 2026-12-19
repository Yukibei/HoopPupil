import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

import app.court.router as court_router_module


class CourtRouterV2Test(unittest.TestCase):
    def setUp(self) -> None:
        self.app = FastAPI()
        self.app.include_router(court_router_module.router)
        self.client = TestClient(self.app)

    def test_analysis_viewer_endpoint_serves_html_shell(self) -> None:
        response = self.client.get("/court/analysis-viewer")

        self.assertEqual(200, response.status_code)
        self.assertIn("court-analyze-form", response.text)
        self.assertIn("/court/analyze-video-v2", response.text)
        self.assertIn("AI 战术复盘", response.text)
        self.assertIn("court-side", response.text)
        self.assertIn("player-model", response.text)

    def test_tactical_review_alias_serves_html_shell(self) -> None:
        response = self.client.get("/court/tactical-review")

        self.assertEqual(200, response.status_code)
        self.assertIn("AI 战术复盘", response.text)
        self.assertIn("court-analyze-form", response.text)

    def test_analyze_video_v2_route_exists(self) -> None:
        response = self.client.post("/court/analyze-video-v2")

        self.assertEqual(422, response.status_code)

    def test_analyze_video_v2_response_exposes_extended_count_fields(self) -> None:
        original_output_dir = court_router_module._OUTPUT_DIR

        class FakePipeline:
            def __init__(self, *_args, **_kwargs) -> None:
                return None

            def process_video(self, _video_path, output_dir):
                output_dir.mkdir(parents=True, exist_ok=True)
                (output_dir / "movement_video.mp4").write_bytes(b"fake movement video")
                (output_dir / "movement_map_123.png").write_bytes(b"fake movement map")
                (output_dir / "trajectory_123.png").write_bytes(b"fake trajectory map")
                return SimpleNamespace(
                    total_frames=489,
                    processed_frames=98,
                    player_count=10,
                    goal_count=0,
                    calibration_success_rate=1.0,
                    team_a_players=3,
                    team_b_players=3,
                    processing_fps=12.0,
                    unique_player_count=3,
                    peak_referee_count=4,
                    peak_active_tracks=10,
                    peak_player_detections=10,
                    peak_referee_detections=4,
                )

        async def fake_run_in_threadpool(func, *args, **kwargs):
            return func(*args, **kwargs)

        with tempfile.TemporaryDirectory() as tmpdir:
            court_router_module._OUTPUT_DIR = Path(tmpdir)
            try:
                with patch.object(court_router_module, "AnalysisPipeline", FakePipeline), patch.object(
                    court_router_module,
                    "run_in_threadpool",
                    fake_run_in_threadpool,
                ):
                    response = self.client.post(
                        "/court/analyze-video-v2",
                        files={"file": ("demo.mp4", b"fake video bytes", "video/mp4")},
                    )
            finally:
                court_router_module._OUTPUT_DIR = original_output_dir

        self.assertEqual(200, response.status_code)
        payload = response.json()
        stats = payload["stats"]
        self.assertRegex(payload["movement_video_url"], r"/court/output/analysis_v2/.+/movement_video\.mp4$")
        self.assertRegex(payload["movement_map_url"], r"/court/output/analysis_v2/.+/movement_map_123\.png$")
        self.assertRegex(payload["trajectory_url"], r"/court/output/analysis_v2/.+/trajectory_123\.png$")
        self.assertEqual(10, stats["player_count"])
        self.assertEqual(3, stats["unique_player_count"])
        self.assertEqual(4, stats["peak_referee_count"])
        self.assertEqual(10, stats["peak_active_tracks"])
        self.assertEqual(10, stats["peak_player_detections"])
        self.assertEqual(4, stats["peak_referee_detections"])

    def test_output_route_supports_nested_mp4_assets(self) -> None:
        original_output_dir = court_router_module._OUTPUT_DIR
        with tempfile.TemporaryDirectory() as tmpdir:
            court_router_module._OUTPUT_DIR = Path(tmpdir)
            try:
                target = court_router_module._OUTPUT_DIR / "demo-run" / "analysis_video.mp4"
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(b"fake mp4 bytes")

                response = self.client.get("/court/output/demo-run/analysis_video.mp4")
            finally:
                court_router_module._OUTPUT_DIR = original_output_dir

        self.assertEqual(200, response.status_code)
        self.assertTrue(response.headers["content-type"].startswith("video/mp4"))
        self.assertEqual(b"fake mp4 bytes", response.content)

    def test_analyze_video_v2_forwards_player_model_and_court_side(self) -> None:
        original_output_dir = court_router_module._OUTPUT_DIR
        captured: dict[str, object] = {}

        class FakePipeline:
            def __init__(self, config) -> None:
                captured["config"] = config

            def process_video(self, _video_path, output_dir):
                output_dir.mkdir(parents=True, exist_ok=True)
                return SimpleNamespace(
                    total_frames=120,
                    processed_frames=24,
                    player_count=9,
                    goal_count=0,
                    calibration_success_rate=1.0,
                    team_a_players=5,
                    team_b_players=4,
                    processing_fps=15.0,
                    unique_player_count=9,
                    peak_referee_count=2,
                    peak_active_tracks=11,
                    peak_player_detections=9,
                    peak_referee_detections=2,
                )

        async def fake_run_in_threadpool(func, *args, **kwargs):
            return func(*args, **kwargs)

        with tempfile.TemporaryDirectory() as tmpdir:
            court_router_module._OUTPUT_DIR = Path(tmpdir)
            try:
                with patch.object(court_router_module, "AnalysisPipeline", FakePipeline), patch.object(
                    court_router_module,
                    "run_in_threadpool",
                    fake_run_in_threadpool,
                ):
                    response = self.client.post(
                        "/court/analyze-video-v2?court_side=right&player_model=models/custom.pt&frame_interval=5&enable_scoring=false",
                        files={"file": ("demo.mp4", b"fake video bytes", "video/mp4")},
                    )
            finally:
                court_router_module._OUTPUT_DIR = original_output_dir

        self.assertEqual(200, response.status_code)
        config = captured["config"]
        self.assertEqual("right", config.court_side)
        self.assertEqual("models/custom.pt", config.player_model_path)
        self.assertEqual(5, config.frame_interval)
        self.assertFalse(config.enable_scoring)


if __name__ == "__main__":
    unittest.main()

