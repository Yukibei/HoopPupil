from __future__ import annotations

import argparse
import logging
import os
from pathlib import Path

import cv2

from app.service_env import load_service_env

logger = logging.getLogger(__name__)
load_service_env()


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="BallShow Analysis Video")
    parser.add_argument("--video", required=True)
    parser.add_argument("--output", default="output/analysis_demo.mp4")
    parser.add_argument("--cache-dir", default="output/cache")
    parser.add_argument("--skip-detect", action="store_true")
    parser.add_argument("--no-skeleton", action="store_true")
    parser.add_argument("--made-conf-high", type=float, default=0.40)
    parser.add_argument("--made-conf-med", type=float, default=0.25)
    parser.add_argument("--rf-api-key", default=os.getenv("ROBOFLOW_API_KEY"))
    parser.add_argument("--rf-primary-model", default="basketball-xil7x/1")
    parser.add_argument("--rf-assist-model", default="basketball-w2xcw/1")
    parser.add_argument("--rf-confidence", type=float, default=0.3)
    parser.add_argument("--reid-repo", default="../TransReID-master_clean")
    parser.add_argument("--reid-config", default="../TransReID-master_clean/configs/BallShow/vit_transreid_stride_web.yml")
    parser.add_argument("--reid-checkpoint", default="../TransReID-master_clean/logs/BallShow_vit_transreid_stride/transformer_160.pth")
    parser.add_argument("--match-threshold", type=float, default=0.74)
    parser.add_argument("--detect-interval", type=int, default=1)
    parser.add_argument("--reid-interval", type=int, default=5)
    parser.add_argument("--min-crop-width", type=int, default=40)
    parser.add_argument("--min-crop-height", type=int, default=60)
    parser.add_argument("--min-box-area", type=float, default=4500.0)
    parser.add_argument("--min-box-height-ratio", type=float, default=0.08)
    parser.add_argument("--min-box-width-ratio", type=float, default=0.02)
    parser.add_argument("--min-aspect-ratio", type=float, default=0.22)
    parser.add_argument("--max-aspect-ratio", type=float, default=1.05)
    parser.add_argument("--top-reject-ratio", type=float, default=0.10)
    parser.add_argument("--upper-court-bottom-ratio", type=float, default=0.40)
    parser.add_argument("--side-margin-ratio", type=float, default=0.04)
    parser.add_argument("--side-reject-max-width-ratio", type=float, default=0.08)
    parser.add_argument("--register-min-track-age", type=int, default=3)
    parser.add_argument("--disable-play-area-filter", action="store_true")
    parser.add_argument("--play-area-update-interval", type=int, default=15)
    parser.add_argument("--play-area-resize-width", type=int, default=320)
    parser.add_argument("--play-area-sample-start-ratio", type=float, default=0.55)
    parser.add_argument("--classifier-weight", type=str, default=None)
    parser.add_argument("--classifier-threshold", type=float, default=0.5)
    return parser


def maybe_build_pose_analyzer(disable_skeleton: bool):
    if disable_skeleton:
        logger.info("Skeleton overlay disabled by flag.")
        return None
    from app.pose.analyzer import PoseAnalyzer, is_available as pose_available

    if not pose_available():
        logger.warning("MediaPipe Pose unavailable, skeleton overlay disabled.")
        return None
    try:
        return PoseAnalyzer(static_image_mode=True, model_complexity=1, min_detection_confidence=0.5)
    except Exception:
        logger.warning("Failed to initialize PoseAnalyzer, skeleton overlay disabled.", exc_info=True)
        return None


def ensure_output_parent(output_path: str) -> None:
    Path(output_path).parent.mkdir(parents=True, exist_ok=True)


def main() -> None:
    args = build_parser().parse_args()
    from app.demo.analysis.renderer import AnalysisRenderer
    from app.demo.detector import PlayerDetector
    from app.demo.filters import build_demo_filter, build_play_area_filter
    from app.demo.person_registry import PersonRegistry
    from app.demo.pipeline import ReIDExtractor
    from app.demo.scoring.cache import load_detections, make_cache_path
    from app.demo.scoring.cli import (
        _build_player_classifier,
        _log_event_summary,
        _update_registry,
        phase1_detect,
        setup_logging,
    )
    from app.demo.scoring.profiler import ScoringProfiler
    from app.demo.scoring.scorer import ScoringContext
    from app.demo.tracker import SimpleTracker

    log_path = setup_logging(args.video, "logs/analysis")
    logger.info("Log file: %s", log_path)

    cache_path = make_cache_path(args.video, args.cache_dir)
    if not args.skip_detect and not cache_path.exists():
        cache_path = phase1_detect(args)
    elif not cache_path.exists():
        raise FileNotFoundError(f"Cache not found: {cache_path}")

    cache = load_detections(cache_path)
    cap = cv2.VideoCapture(args.video)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    output_path = args.output or "output/analysis_demo.mp4"
    ensure_output_parent(output_path)
    writer = cv2.VideoWriter(output_path, cv2.VideoWriter_fourcc(*"mp4v"), cache.fps, (width, height))

    person_detector = PlayerDetector()
    tracker = SimpleTracker(max_lost=30)
    registry = PersonRegistry(match_threshold=args.match_threshold)
    reid = ReIDExtractor(args.reid_repo, args.reid_config, args.reid_checkpoint)
    scoring = ScoringContext(fps=cache.fps, conf_high=args.made_conf_high, conf_med=args.made_conf_med)
    renderer = AnalysisRenderer(width, height, cache.fps)
    demo_filter = build_demo_filter(args)
    play_area_filter = build_play_area_filter(args)
    player_classifier = _build_player_classifier(args)
    pose_analyzer = maybe_build_pose_analyzer(args.no_skeleton)
    profiler = ScoringProfiler()
    frame_shape = (height, width)
    last_person_dets: list = []

    try:
        for frame_idx, bb_dets in enumerate(cache.frames):
            ok, frame = cap.read()
            if not ok:
                logger.warning("Video ended early at frame %d", frame_idx)
                break

            if frame_idx % args.detect_interval == 0:
                person_dets = person_detector.detect(frame)
                if play_area_filter is not None:
                    play_area_filter.update(frame, frame_idx)
                last_person_dets = [
                    det for det in person_dets
                    if demo_filter.keep_detection(det, frame_shape, play_area_filter)
                ]

            tracks = tracker.update(last_person_dets)
            frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            _update_registry(
                args,
                tracks,
                registry,
                reid,
                demo_filter,
                play_area_filter,
                frame_shape,
                frame_rgb,
                player_classifier,
                profiler,
                frame_idx,
            )
            score_event = scoring.process_frame(bb_dets, registry.track_to_person, tracks)
            skeleton = pose_analyzer.analyze(frame_rgb) if pose_analyzer is not None else None
            rendered = renderer.render_frame(
                frame,
                frame_idx,
                cache.total_frames,
                tracks,
                registry.track_to_person,
                bb_dets,
                skeleton=skeleton,
                new_score_event=score_event,
            )
            writer.write(rendered)
            if frame_idx % 50 == 0:
                logger.info("Analysis progress: %d/%d", frame_idx, cache.total_frames)
    finally:
        cap.release()
        writer.release()
        if pose_analyzer is not None:
            pose_analyzer.close()

    _log_event_summary(scoring)
    logger.info("Analysis video saved: %s", output_path)


if __name__ == "__main__":
    main()
