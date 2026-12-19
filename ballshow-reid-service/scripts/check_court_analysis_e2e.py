from __future__ import annotations

import argparse
import json
import logging
import sys
from datetime import datetime
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from app.court.analysis_pipeline import AnalysisConfig, AnalysisPipeline


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Run court analysis pipeline end-to-end on a local sample video.")
    parser.add_argument("--video", help="Optional video path. If omitted, a built-in sample is used.")
    parser.add_argument("--output-dir", default="output/analysis_e2e")
    parser.add_argument("--log-dir", default="logs/court")
    parser.add_argument("--frame-interval", type=int, default=5)
    parser.add_argument("--court-type", choices=("indoor", "outdoor"), default="indoor")
    parser.add_argument("--player-model", default="models/bpdv1.pt")
    return parser


def pick_default_video(repo_root: Path) -> Path:
    candidates = [
        repo_root / "output" / "sample2.mp4",
        repo_root / "output" / "sample1.mp4",
    ]
    for candidate in candidates:
        if candidate.exists():
            return candidate
    raise FileNotFoundError("No default court analysis sample video found.")


def validate_outputs(output_dir: Path) -> dict[str, str]:
    video_path = output_dir / "analysis_video.mp4"
    stats_path = output_dir / "stats.json"
    if not video_path.exists() or video_path.stat().st_size == 0:
        raise FileNotFoundError(f"Missing analysis video: {video_path}")
    if not stats_path.exists() or stats_path.stat().st_size == 0:
        raise FileNotFoundError(f"Missing stats JSON: {stats_path}")
    trajectory = sorted(output_dir.glob("trajectory_*.png"))
    return {
        "video": str(video_path),
        "stats": str(stats_path),
        "trajectory": str(trajectory[-1]) if trajectory else "",
    }


def configure_logging(log_dir: Path) -> Path:
    log_dir.mkdir(parents=True, exist_ok=True)
    log_path = log_dir / f"court_analysis_e2e_{datetime.now().strftime('%Y%m%d_%H%M%S')}.log"
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
        handlers=[logging.FileHandler(log_path, encoding="utf-8"), logging.StreamHandler()],
        force=True,
    )
    return log_path


def main() -> None:
    args = build_parser().parse_args()
    video_path = Path(args.video).resolve() if args.video else pick_default_video(REPO_ROOT)
    if not video_path.exists():
        raise SystemExit(f"Video not found: {video_path}")
    output_dir = Path(args.output_dir).resolve()
    log_path = configure_logging(Path(args.log_dir).resolve())
    logging.info("Running court analysis e2e with video=%s player_model=%s", video_path, args.player_model)
    pipeline = AnalysisPipeline(
        AnalysisConfig(
            court_type=args.court_type,
            frame_interval=args.frame_interval,
            player_model_path=args.player_model,
            enable_scoring=False,
        )
    )
    stats = pipeline.process_video(video_path, output_dir)
    artifacts = validate_outputs(output_dir)
    summary_path = output_dir / "e2e_summary.json"
    summary = {
        "video": str(video_path),
        "player_model": args.player_model,
        "log": str(log_path),
        "artifacts": artifacts,
        "stats": {
            "processed_frames": stats.processed_frames,
            "player_count": stats.player_count,
            "unique_player_count": stats.unique_player_count,
            "peak_referee_count": stats.peak_referee_count,
            "peak_active_tracks": stats.peak_active_tracks,
            "peak_player_detections": stats.peak_player_detections,
            "peak_referee_detections": stats.peak_referee_detections,
            "goal_count": stats.goal_count,
            "calibration_success_rate": stats.calibration_success_rate,
            "processing_fps": stats.processing_fps,
        },
    }
    summary_path.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"video={video_path}")
    print(f"analysis={artifacts['video']}")
    print(f"stats={artifacts['stats']}")
    if artifacts["trajectory"]:
        print(f"trajectory={artifacts['trajectory']}")
    print(f"summary={summary_path}")
    print(f"log={log_path}")


if __name__ == "__main__":
    main()
