from __future__ import annotations

import argparse
import logging
import os
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

import cv2
import numpy as np

from app.clip.frames import run_ffmpeg
from app.court.analysis import AnalysisPresentationOps, AnalysisRuntimeOps, AnalysisTeamOps, CALIBRATE_INTERVAL
from app.court.calibrator import CourtCalibrator
from app.court.rendering.minimap import MiniMap
from app.court.analysis.team_classifier import TeamClassifier
from app.court.rendering.trajectory import TrajectoryVisualizer
from app.demo.person_registry import PersonRegistry

logger = logging.getLogger(__name__)

@dataclass
class AnalysisConfig:
    court_type: str = "indoor"
    court_side: Literal["auto", "left", "right"] = "auto"
    frame_interval: int = 1
    calibrate_interval: int = CALIBRATE_INTERVAL
    enable_scoring: bool = True
    enable_skeleton: bool = False
    minimap_width: int = 400
    minimap_height: int = 220
    player_model_path: str = "models/bpdv1.pt"
    player_conf: float = 0.25
    player_min_area: int = 500
    homography_ema_alpha: float = 0.8
    player_ema_alpha: float = 0.7

@dataclass
class AnalysisStats:
    total_frames: int = 0
    processed_frames: int = 0
    player_count: int = 0
    goal_count: int = 0
    calibration_success_rate: float = 0.0
    team_a_players: int = 0
    team_b_players: int = 0
    processing_fps: float = 0.0
    unique_player_count: int = 0
    peak_referee_count: int = 0
    peak_active_tracks: int = 0
    peak_player_detections: int = 0
    peak_referee_detections: int = 0

class AnalysisPipeline(AnalysisRuntimeOps, AnalysisTeamOps, AnalysisPresentationOps):
    def __init__(self, config: AnalysisConfig | None = None):
        self.config = config or AnalysisConfig()
        self._calibrator = CourtCalibrator(homography_ema_alpha=self.config.homography_ema_alpha)
        self._minimap = MiniMap(self.config.minimap_width, self.config.minimap_height)
        self._team_classifier = TeamClassifier()
        self._trajectory_viz = TrajectoryVisualizer()
        self._tracker = None
        self._player_detector = None
        self._basketball_detector = None
        self._scoring = None
        self._renderer = None
        self._player_ema_alpha = float(np.clip(self.config.player_ema_alpha, 0.0, 1.0))
        self._player_position_ema: dict[int, tuple[float, float]] = {}
        self._person_registry = PersonRegistry(match_threshold=0.55)
        self._reid_extractor = None
        self._track_to_person: dict[int, int] = {}
        self._person_team_votes: dict[int, dict[str, int]] = {}
        self._recovery_count: int = 0
        self._reset_runtime_counts()

    def _init_reid_extractor(self) -> None:
        try:
            from app.reid.extractor import ReIDExtractor
            self._reid_extractor = ReIDExtractor()
            logger.info("ReID extractor loaded (TransReID)")
        except Exception as exc:
            logger.warning("ReID extractor unavailable (%s), falling back to histogram features", exc)
            self._reid_extractor = None

    def process_video(self, video_path: Path, output_dir: Path) -> AnalysisStats:
        from app.demo.analysis.renderer import AnalysisRenderer
        from app.demo.detector import PlayerDetector
        from app.demo.scoring.detector import FrameDetections
        from app.demo.scoring.scorer import ScoringContext
        from app.demo.tracker import SimpleTracker

        cap = cv2.VideoCapture(str(video_path))
        if not cap.isOpened():
            raise ValueError(f"Cannot open video: {video_path}")
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        output_dir.mkdir(parents=True, exist_ok=True)
        out_size = self._build_output_size(width, height)
        minimap_size = self._normalized_video_size(*self._minimap.size)
        analysis_raw_path = output_dir / "analysis_video_raw.mp4"
        movement_raw_path = output_dir / "movement_video_raw.mp4"
        writer = self._build_writer(analysis_raw_path, fps, out_size)
        movement_writer = self._build_writer(movement_raw_path, fps, minimap_size)
        self._player_detector = PlayerDetector(model_path=self.config.player_model_path, conf_threshold=self.config.player_conf, min_area=self.config.player_min_area, nms_iou=0.45)
        self._tracker = SimpleTracker(high_thresh=0.5, low_thresh=0.2, max_lost=60)
        self._renderer = AnalysisRenderer(width=width, height=height, fps=fps)
        self._init_basketball_detector()
        self._init_reid_extractor()
        self._scoring = ScoringContext(fps=fps) if self._basketball_detector and self.config.enable_scoring else None
        all_trajectories: dict[str, list[tuple[float, float, float]]] = {}
        team_a_ids: set[str] = set()
        team_b_ids: set[str] = set()
        calibration_attempts = calibration_successes = goal_count = processed = frame_idx = 0
        self._reset_runtime_counts()
        start_time = time.time()
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            if frame_idx % self.config.frame_interval != 0:
                frame_idx += 1
                continue
            if frame_idx % self.config.calibrate_interval == 0:
                calibration_attempts += 1
                result = self._calibrator.calibrate_auto(frame, court_type=self.config.court_type, court_side=self.config.court_side)
                calibration_successes += int(result.success)
                if self._calibrator.last_camera_cut_detected:
                    self._reset_temporal_state()
            detections = self._player_detector.detect(frame)
            tracks = self._tracker.update(detections)
            active_tracks = {track.track_id: track for track in tracks if track.is_active}
            team_assignments, team_a_list, team_b_list, referee_list = self._collect_team_data(frame, active_tracks, frame_idx, fps, all_trajectories, team_a_ids, team_b_ids)
            self._update_runtime_counts(detections, tracks, team_a_list, team_b_list, referee_list)
            score_event = None
            frame_dets = FrameDetections(frame_idx=frame_idx)
            if self._basketball_detector and self._scoring:
                score_event, frame_dets = self._detect_scoring(frame, frame_idx, active_tracks, tracks)
                if score_event is not None:
                    goal_count += 1
                    self._minimap.trigger_goal_flash()
            minimap_frame = self._minimap.render(team_a=team_a_list, team_b=team_b_list, referees=referee_list, team_a_color=self._display_color("A"), team_b_color=self._display_color("B"))
            movement_writer.write(self._fit_frame_to_size(minimap_frame, minimap_size))
            annotated = self._render_analysis_frame(frame, tracks, team_assignments, frame_idx, total_frames, frame_dets, score_event)
            writer.write(self._compose_output(annotated, minimap_frame, goal_count, out_size))
            processed += 1
            if processed % 200 == 0:
                elapsed = time.time() - start_time
                logger.info("Analysis progress: %d/%d frames (%.1f fps)", frame_idx, total_frames, processed / max(elapsed, 0.1))
            frame_idx += 1
        cap.release()
        writer.release()
        movement_writer.release()
        self._finalize_output_videos(video_path, analysis_raw_path, movement_raw_path)
        stats = self._build_stats(total_frames=total_frames, processed=processed, player_count=self._peak_on_court_player_count, goal_count=goal_count, calibration_successes=calibration_successes, calibration_attempts=calibration_attempts, team_a_players=len(team_a_ids), team_b_players=len(team_b_ids), elapsed=time.time() - start_time, unique_player_count=len(all_trajectories), peak_referee_count=self._peak_on_court_referee_count, peak_active_tracks=self._peak_active_tracks, peak_player_detections=self._peak_player_detections, peak_referee_detections=self._peak_referee_detections)
        self._write_outputs(output_dir, all_trajectories, stats)
        logger.info("Analysis complete: %d frames, peak_players=%d, unique_players=%d, %d goals, %.0f%% calibration success, %.1f fps", processed, stats.player_count, stats.unique_player_count, goal_count, stats.calibration_success_rate * 100, stats.processing_fps)
        return stats

    @staticmethod
    def _build_stats(total_frames: int, processed: int, player_count: int, goal_count: int, calibration_successes: int, calibration_attempts: int, team_a_players: int, team_b_players: int, elapsed: float, unique_player_count: int = 0, peak_referee_count: int = 0, peak_active_tracks: int = 0, peak_player_detections: int = 0, peak_referee_detections: int = 0) -> AnalysisStats:
        return AnalysisStats(total_frames=total_frames, processed_frames=processed, player_count=player_count, goal_count=goal_count, calibration_success_rate=calibration_successes / max(calibration_attempts, 1), team_a_players=team_a_players, team_b_players=team_b_players, processing_fps=processed / max(elapsed, 0.1), unique_player_count=unique_player_count, peak_referee_count=peak_referee_count, peak_active_tracks=peak_active_tracks, peak_player_detections=peak_player_detections, peak_referee_detections=peak_referee_detections)

    @staticmethod
    def _build_writer(output_path: Path, fps: float, out_size: tuple[int, int]) -> cv2.VideoWriter:
        return cv2.VideoWriter(str(output_path), cv2.VideoWriter_fourcc(*"mp4v"), fps, out_size)

    @staticmethod
    def _normalized_video_size(width: int, height: int) -> tuple[int, int]:
        normalized_width = width if width % 2 == 0 else width + 1
        normalized_height = height if height % 2 == 0 else height + 1
        return normalized_width, normalized_height

    @staticmethod
    def _fit_frame_to_size(frame: np.ndarray, target_size: tuple[int, int]) -> np.ndarray:
        target_width, target_height = target_size
        if frame.shape[1] == target_width and frame.shape[0] == target_height:
            return frame
        return cv2.resize(frame, (target_width, target_height), interpolation=cv2.INTER_CUBIC)

    def _export_browser_video(self, source_video: Path, raw_video: Path, output_path: Path) -> None:
        _ = source_video
        if not raw_video.exists():
            return
        try:
            ffmpeg_command = [
                "ffmpeg",
                "-y",
                "-i",
                str(raw_video),
                "-an",
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "23",
            ]
            if output_path.name == "movement_video.mp4":
                ffmpeg_command.extend(["-profile:v", "baseline", "-level", "3.0"])
            ffmpeg_command.extend([
                "-pix_fmt",
                "yuv420p",
                "-movflags",
                "+faststart",
                str(output_path),
            ])
            run_ffmpeg(ffmpeg_command)
        except RuntimeError as exc:
            logger.warning("Browser-ready video export failed for %s: %s", output_path.name, exc)
            raw_video.replace(output_path)
            return
        raw_video.unlink(missing_ok=True)

    def _finalize_output_videos(
        self,
        source_video: Path,
        raw_analysis_video: Path,
        raw_movement_video: Path,
    ) -> tuple[Path, Path]:
        analysis_video_path = raw_analysis_video.with_name("analysis_video.mp4")
        movement_video_path = raw_movement_video.with_name("movement_video.mp4")
        self._export_browser_video(source_video, raw_analysis_video, analysis_video_path)
        self._export_browser_video(source_video, raw_movement_video, movement_video_path)
        raw_analysis_video.unlink(missing_ok=True)
        raw_movement_video.unlink(missing_ok=True)
        return analysis_video_path, movement_video_path

    def _init_basketball_detector(self) -> None:
        api_key = os.getenv("ROBOFLOW_API_KEY", "")
        if not api_key:
            self._basketball_detector = None
            return
        try:
            from app.demo.scoring.detector import BasketballDetector
            self._basketball_detector = BasketballDetector(api_key=api_key)
        except Exception:
            logger.exception("BasketballDetector init failed")
            self._basketball_detector = None

    def _detect_scoring(self, frame, frame_idx, active_tracks, tracks):
        from app.demo.scoring.detector import FrameDetections
        empty = FrameDetections(frame_idx=frame_idx)
        try:
            person_map = {track_id: self._track_to_person.get(track_id, track_id) for track_id in active_tracks}
            frame_dets = self._basketball_detector.detect_frame(frame, frame_idx=frame_idx)
            score_event = self._scoring.process_frame(frame_dets, person_map=person_map, tracks=tracks)
            return score_event, frame_dets
        except Exception:
            return None, empty

def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    parser = argparse.ArgumentParser(description="Basketball analysis pipeline")
    parser.add_argument("--video", required=True, help="Input video path")
    parser.add_argument("--output", default="./output/analysis", help="Output directory")
    parser.add_argument("--court-type", default="indoor", choices=["indoor", "outdoor"])
    parser.add_argument("--frame-interval", type=int, default=1)
    parser.add_argument("--court-side", default="auto", choices=["auto", "left", "right"])
    parser.add_argument("--player-model", default="models/bpdv1.pt", help="Player detector model path")
    parser.add_argument("--no-scoring", action="store_true", help="Disable scoring detection")
    args = parser.parse_args()
    stats = AnalysisPipeline(AnalysisConfig(court_type=args.court_type, court_side=args.court_side, frame_interval=args.frame_interval, player_model_path=args.player_model, enable_scoring=not args.no_scoring)).process_video(Path(args.video), Path(args.output))
    print(f"\nAnalysis complete: {stats.processed_frames} frames, peak {stats.player_count} players, {stats.unique_player_count} unique players, {stats.goal_count} goals")
    print(f"Processing speed: {stats.processing_fps:.1f} fps")
    print(f"Calibration success rate: {stats.calibration_success_rate * 100:.0f}%")

if __name__ == "__main__":
    main()

