import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import numpy as np

from app.court.analysis_pipeline import AnalysisConfig, AnalysisPipeline
from app.court.schemas import AnalyzeVideoV2Stats
from app.court.analysis.team_classifier import (
    DISPLAY_TEAM_A_COLOR,
    DISPLAY_TEAM_B_COLOR,
    TeamClassifier,
)
from app.demo.tracker import Track


class TrackingTeamClassifier:
    def __init__(self) -> None:
        self.classify_calls = 0
        self.team_a_bgr = (20, 20, 20)
        self.team_b_bgr = (30, 30, 30)
        self.display_team_a_bgr = (0, 255, 255)
        self.display_team_b_bgr = (255, 255, 0)

    def classify(self, frame, x1, y1, x2, y2) -> str:
        self.classify_calls += 1
        return "A"


class SequenceTeamClassifier:
    def __init__(self, labels: list[str]) -> None:
        self._labels = labels
        self.classify_calls = 0
        self.team_a_bgr = (20, 20, 20)
        self.team_b_bgr = (30, 30, 30)
        self.display_team_a_bgr = (0, 255, 255)
        self.display_team_b_bgr = (255, 255, 0)

    def classify(self, frame, x1, y1, x2, y2) -> str:
        idx = min(self.classify_calls, len(self._labels) - 1)
        self.classify_calls += 1
        return self._labels[idx]


class TrackingRenderer:
    def __init__(self) -> None:
        self.calls: list[dict[str, object]] = []

    def render_frame(self, **kwargs):
        self.calls.append(kwargs)
        frame = kwargs["frame"].copy()
        frame[:, :] = (12, 34, 56)
        return frame


class StubCalibrator:
    def __init__(self) -> None:
        self.is_calibrated = True
        self.points: list[tuple[float, float]] = []

    def transform_point(self, *_args) -> tuple[float, float]:
        return self.points.pop(0)


class StubMiniMap:
    def __init__(self) -> None:
        self.reset_calls = 0

    def reset_temporal_state(self) -> None:
        self.reset_calls += 1


class FakeCapture:
    def __init__(self, *_args, **_kwargs) -> None:
        self._reads = 0

    def isOpened(self) -> bool:
        return True

    def get(self, prop: int) -> float:
        import cv2

        if prop == cv2.CAP_PROP_FPS:
            return 25.0
        if prop == cv2.CAP_PROP_FRAME_COUNT:
            return 0
        if prop == cv2.CAP_PROP_FRAME_WIDTH:
            return 1280
        if prop == cv2.CAP_PROP_FRAME_HEIGHT:
            return 720
        return 0.0

    def read(self):
        self._reads += 1
        return False, None

    def release(self) -> None:
        return None


class FakeWriter:
    def write(self, _frame) -> None:
        return None

    def release(self) -> None:
        return None


class RecordingDetector:
    calls: list[dict[str, object]] = []

    def __init__(self, model_path: str, conf_threshold: float, min_area: int, nms_iou: float) -> None:
        type(self).calls.append(
            {
                "model_path": model_path,
                "conf_threshold": conf_threshold,
                "min_area": min_area,
                "nms_iou": nms_iou,
            }
        )

    def detect(self, _frame):
        return []


class FakeTracker:
    def __init__(self, *args, **kwargs) -> None:
        self.args = args
        self.kwargs = kwargs

    def update(self, _detections):
        return []


class FakeRenderer:
    def __init__(self, *args, **kwargs) -> None:
        self.args = args
        self.kwargs = kwargs

    def render_frame(self, **kwargs):
        return kwargs["frame"]


class CourtAnalysisPipelineTest(unittest.TestCase):
    def setUp(self) -> None:
        RecordingDetector.calls = []

    def test_draw_detections_uses_cached_team_assignments(self) -> None:
        pipeline = AnalysisPipeline()
        classifier = TrackingTeamClassifier()
        pipeline._team_classifier = classifier
        frame = np.zeros((80, 80, 3), dtype=np.uint8)
        tracks = [
            Track(x1=5, y1=5, x2=25, y2=30, track_id=1),
            Track(x1=40, y1=10, x2=65, y2=35, track_id=2),
        ]

        annotated = pipeline._draw_detections(frame, tracks, {1: "A", 2: "B"})

        self.assertEqual(0, classifier.classify_calls)
        self.assertEqual(classifier.display_team_a_bgr, tuple(int(v) for v in annotated[5, 5]))
        self.assertEqual(classifier.display_team_b_bgr, tuple(int(v) for v in annotated[10, 40]))

    def test_render_analysis_frame_reuses_renderer_overlay_and_team_boxes(self) -> None:
        pipeline = AnalysisPipeline()
        pipeline._team_classifier = TrackingTeamClassifier()
        renderer = TrackingRenderer()
        pipeline._renderer = renderer
        frame = np.zeros((80, 80, 3), dtype=np.uint8)
        tracks = [
            Track(x1=5, y1=5, x2=25, y2=30, track_id=1),
            Track(x1=40, y1=10, x2=65, y2=35, track_id=2),
        ]

        annotated = pipeline._render_analysis_frame(
            frame=frame,
            tracks=tracks,
            team_assignments={1: "A", 2: "B"},
            frame_idx=12,
            total_frames=200,
            bb_dets=object(),
            score_event=object(),
        )

        self.assertEqual(1, len(renderer.calls))
        self.assertEqual({1: 1, 2: 2}, renderer.calls[0]["track_to_person"])
        self.assertEqual((12, 34, 56), tuple(int(v) for v in annotated[20, 20]))
        self.assertEqual(pipeline._team_classifier.display_team_a_bgr, tuple(int(v) for v in annotated[5, 5]))
        self.assertEqual(pipeline._team_classifier.display_team_b_bgr, tuple(int(v) for v in annotated[10, 40]))

    def test_collect_team_data_smooths_player_court_positions_with_ema(self) -> None:
        pipeline = AnalysisPipeline(AnalysisConfig(player_ema_alpha=0.7))
        pipeline._calibrator = StubCalibrator()
        pipeline._calibrator.points = [(10.0, 5.0), (20.0, 5.0)]
        pipeline._team_classifier = TrackingTeamClassifier()
        pipeline._track_to_person = {1: 101}
        frame = np.zeros((80, 80, 3), dtype=np.uint8)
        track = Track(x1=5, y1=5, x2=25, y2=30, track_id=1)
        active_tracks = {1: track}
        trajectories: dict[str, list[tuple[float, float, float]]] = {}
        team_a_ids: set[str] = set()
        team_b_ids: set[str] = set()

        _, first_team_a, _, _ = pipeline._collect_team_data(
            frame, active_tracks, frame_idx=0, fps=30.0,
            all_trajectories=trajectories,
            team_a_ids=team_a_ids, team_b_ids=team_b_ids,
        )
        _, second_team_a, _, _ = pipeline._collect_team_data(
            frame, active_tracks, frame_idx=1, fps=30.0,
            all_trajectories=trajectories,
            team_a_ids=team_a_ids, team_b_ids=team_b_ids,
        )

        self.assertEqual((10.0, 5.0, 101), first_team_a[0])
        self.assertAlmostEqual(17.0, second_team_a[0][0])
        self.assertAlmostEqual(5.0, second_team_a[0][1])
        self.assertEqual(101, second_team_a[0][2])

    def test_collect_team_data_routes_referees_outside_team_lists(self) -> None:
        pipeline = AnalysisPipeline(AnalysisConfig(player_ema_alpha=0.7))
        pipeline._calibrator = StubCalibrator()
        pipeline._calibrator.points = [(9.0, 6.0), (18.0, 7.0)]
        classifier = TrackingTeamClassifier()
        pipeline._team_classifier = classifier
        pipeline._track_to_person = {1: 101, 2: 202}
        frame = np.zeros((80, 80, 3), dtype=np.uint8)
        active_tracks = {
            1: Track(x1=5, y1=5, x2=20, y2=30, track_id=1, label="referee"),
            2: Track(x1=25, y1=8, x2=45, y2=35, track_id=2, label="player"),
        }
        trajectories: dict[str, list[tuple[float, float, float]]] = {}
        team_a_ids: set[str] = set()
        team_b_ids: set[str] = set()

        team_assignments, team_a, team_b, referees = pipeline._collect_team_data(
            frame, active_tracks, frame_idx=0, fps=30.0,
            all_trajectories=trajectories,
            team_a_ids=team_a_ids, team_b_ids=team_b_ids,
        )

        self.assertEqual(1, classifier.classify_calls)
        self.assertEqual({2: "A"}, team_assignments)
        self.assertEqual([(18.0, 7.0, 202)], team_a)
        self.assertEqual([], team_b)
        self.assertEqual([(9.0, 6.0)], referees)

    def test_vote_team_keeps_majority_result_for_same_person(self) -> None:
        pipeline = AnalysisPipeline()

        results = [pipeline._vote_team(101, label) for label in ["A", "A", "A", "A", "A", "B", "B"]]

        self.assertEqual(["A", "A", "A", "A", "A", "A", "A"], results)
        self.assertEqual({"A": 5, "B": 2}, pipeline._person_team_votes[101])

    def test_collect_team_data_stabilizes_team_by_person_votes_across_track_changes(self) -> None:
        pipeline = AnalysisPipeline(AnalysisConfig(player_ema_alpha=0.7))
        pipeline._calibrator = StubCalibrator()
        pipeline._calibrator.points = [(10.0, 5.0), (11.0, 5.5)]
        pipeline._team_classifier = SequenceTeamClassifier(["A", "B"])
        pipeline._track_to_person = {1: 101, 2: 101}
        frame = np.zeros((80, 80, 3), dtype=np.uint8)
        trajectories: dict[str, list[tuple[float, float, float]]] = {}
        team_a_ids: set[str] = set()
        team_b_ids: set[str] = set()

        first_assignments, first_team_a, first_team_b, _ = pipeline._collect_team_data(
            frame,
            {1: Track(x1=5, y1=5, x2=25, y2=30, track_id=1)},
            frame_idx=0,
            fps=30.0,
            all_trajectories=trajectories,
            team_a_ids=team_a_ids,
            team_b_ids=team_b_ids,
        )
        second_assignments, second_team_a, second_team_b, _ = pipeline._collect_team_data(
            frame,
            {2: Track(x1=6, y1=6, x2=26, y2=31, track_id=2)},
            frame_idx=1,
            fps=30.0,
            all_trajectories=trajectories,
            team_a_ids=team_a_ids,
            team_b_ids=team_b_ids,
        )

        self.assertEqual({1: "A"}, first_assignments)
        self.assertEqual({2: "A"}, second_assignments)
        self.assertEqual([], first_team_b)
        self.assertEqual([], second_team_b)
        self.assertEqual(["P101"], sorted(team_a_ids))
        self.assertEqual(set(), team_b_ids)
        self.assertEqual(101, first_team_a[0][2])
        self.assertEqual(101, second_team_a[0][2])

    def test_reset_temporal_state_clears_player_smoothing_team_votes_and_resets_minimap(self) -> None:
        pipeline = AnalysisPipeline()
        pipeline._player_position_ema = {101: (12.0, 4.0)}
        pipeline._person_team_votes = {101: {"A": 3, "B": 1}}
        pipeline._minimap = StubMiniMap()

        pipeline._reset_temporal_state()

        self.assertEqual({}, pipeline._player_position_ema)
        self.assertEqual({}, pipeline._person_team_votes)
        self.assertEqual(1, pipeline._minimap.reset_calls)

    def test_draw_detections_renders_referees_in_gray(self) -> None:
        pipeline = AnalysisPipeline()
        pipeline._team_classifier = TrackingTeamClassifier()
        frame = np.zeros((90, 90, 3), dtype=np.uint8)
        tracks = [
            Track(x1=5, y1=20, x2=25, y2=45, track_id=1, label="referee"),
            Track(x1=40, y1=20, x2=65, y2=50, track_id=2, label="player"),
        ]

        annotated = pipeline._draw_detections(frame, tracks, {2: "B"})

        self.assertEqual((120, 120, 120), tuple(int(v) for v in annotated[20, 5]))
        self.assertEqual(pipeline._team_classifier.display_team_b_bgr, tuple(int(v) for v in annotated[20, 40]))

    def test_display_track_label_uses_track_id_for_players(self) -> None:
        pipeline = AnalysisPipeline()

        self.assertEqual("T7", pipeline._display_track_label(Track(x1=0, y1=0, x2=10, y2=10, track_id=7, label="player")))
        self.assertEqual("REF", pipeline._display_track_label(Track(x1=0, y1=0, x2=10, y2=10, track_id=9, label="referee")))

    def test_build_stats_uses_peak_on_court_count_and_keeps_unique_count(self) -> None:
        stats = AnalysisPipeline._build_stats(
            total_frames=200,
            processed=40,
            player_count=9,
            goal_count=1,
            calibration_successes=8,
            calibration_attempts=10,
            team_a_players=5,
            team_b_players=4,
            elapsed=4.0,
            unique_player_count=3,
            peak_referee_count=2,
            peak_active_tracks=11,
            peak_player_detections=9,
            peak_referee_detections=2,
        )

        self.assertEqual(9, stats.player_count)
        self.assertEqual(3, stats.unique_player_count)
        self.assertEqual(2, stats.peak_referee_count)
        self.assertEqual(11, stats.peak_active_tracks)
        self.assertEqual(9, stats.peak_player_detections)
        self.assertEqual(2, stats.peak_referee_detections)

    def test_process_video_initializes_detector_from_analysis_config(self) -> None:
        pipeline = AnalysisPipeline(
            AnalysisConfig(
                player_model_path="models/bpdv1.pt",
                player_conf=0.25,
                player_min_area=500,
            )
        )

        with TemporaryDirectory() as tmpdir:
            output_dir = Path(tmpdir) / "analysis"
            with patch("cv2.VideoCapture", return_value=FakeCapture()), \
                    patch("app.demo.detector.PlayerDetector", RecordingDetector), \
                    patch("app.demo.tracker.SimpleTracker", FakeTracker), \
                    patch("app.demo.analysis.renderer.AnalysisRenderer", FakeRenderer), \
                    patch.object(AnalysisPipeline, "_build_writer", return_value=FakeWriter()), \
                    patch.object(AnalysisPipeline, "_init_basketball_detector", return_value=None), \
                    patch.object(AnalysisPipeline, "_init_reid_extractor", return_value=None), \
                    patch.object(AnalysisPipeline, "_write_outputs", return_value=None):
                pipeline.process_video(Path(tmpdir) / "fake.mp4", output_dir)

        self.assertEqual(
            [
                {
                    "model_path": "models/bpdv1.pt",
                    "conf_threshold": 0.25,
                    "min_area": 500,
                    "nms_iou": 0.45,
                }
            ],
            RecordingDetector.calls,
        )

    def test_finalize_output_videos_exports_browser_ready_analysis_and_movement_videos(self) -> None:
        pipeline = AnalysisPipeline()

        with TemporaryDirectory() as tmpdir:
            output_dir = Path(tmpdir)
            source_video = output_dir / "source.mp4"
            raw_analysis_video = output_dir / "analysis_video_raw.mp4"
            raw_movement_video = output_dir / "movement_video_raw.mp4"
            source_video.write_bytes(b"source")
            raw_analysis_video.write_bytes(b"raw-analysis")
            raw_movement_video.write_bytes(b"raw-movement")
            export_calls: list[tuple[str, str, str]] = []

            def fake_export(source_path: Path, raw_path: Path, output_path: Path) -> None:
                export_calls.append((source_path.name, raw_path.name, output_path.name))
                output_path.write_bytes(b"browser-ready")

            with patch.object(AnalysisPipeline, "_export_browser_video", side_effect=fake_export):
                analysis_path, movement_path = pipeline._finalize_output_videos(
                    source_video,
                    raw_analysis_video,
                    raw_movement_video,
                )

            self.assertEqual("analysis_video.mp4", analysis_path.name)
            self.assertEqual("movement_video.mp4", movement_path.name)
            self.assertEqual(
                [
                    ("source.mp4", "analysis_video_raw.mp4", "analysis_video.mp4"),
                    ("source.mp4", "movement_video_raw.mp4", "movement_video.mp4"),
                ],
                export_calls,
            )
            self.assertFalse(raw_analysis_video.exists())
            self.assertFalse(raw_movement_video.exists())



class AnalysisSchemaTest(unittest.TestCase):
    def test_analyze_video_v2_stats_accepts_extended_count_fields(self) -> None:
        stats = AnalyzeVideoV2Stats(
            total_frames=100,
            processed_frames=20,
            player_count=10,
            goal_count=1,
            calibration_success_rate=1.0,
            team_a_players=5,
            team_b_players=5,
            processing_fps=12.0,
            unique_player_count=3,
            peak_referee_count=2,
            peak_active_tracks=10,
            peak_player_detections=10,
            peak_referee_detections=2,
        )

        self.assertEqual(3, stats.unique_player_count)
        self.assertEqual(2, stats.peak_referee_count)

class TeamClassifierDisplayColorTest(unittest.TestCase):
    def test_display_colors_fall_back_to_high_contrast_palette_when_clusters_are_close(self) -> None:
        classifier = TeamClassifier()
        classifier._team_colors["A"] = np.array([10.0, 210.0, 210.0], dtype=np.float32)
        classifier._team_colors["B"] = np.array([14.0, 205.0, 205.0], dtype=np.float32)

        self.assertEqual(DISPLAY_TEAM_A_COLOR, classifier.display_team_a_bgr)
        self.assertEqual(DISPLAY_TEAM_B_COLOR, classifier.display_team_b_bgr)


if __name__ == "__main__":
    unittest.main()
