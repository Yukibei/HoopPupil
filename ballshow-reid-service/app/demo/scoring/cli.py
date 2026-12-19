"""BallShow scoring CLI: detect, replay, score, and generate highlight."""
from __future__ import annotations

import argparse
import logging
import os
import time
from collections.abc import Callable
from pathlib import Path

import cv2

from app.demo.detector import PlayerDetector
from app.demo.filters import build_demo_filter, build_play_area_filter
from app.demo.person_registry import PersonRegistry
from app.demo.pipeline import ReIDExtractor
from app.demo.scoring.cache import DetectionCache, load_detections, make_cache_path, save_detections
from app.demo.scoring.detector import BasketballDetector, FrameDetections
from app.demo.scoring.highlight import generate_scoring_highlight, limit_score_events
from app.demo.scoring.logging_setup import setup_scoring_logging
from app.demo.scoring.profiler import ScoringProfiler
from app.demo.scoring.runtime import build_player_classifier, resolve_identity_lookup, update_registry
from app.demo.scoring.scorer import ScoringContext
from app.demo.scoring.target_highlights import filter_target_events, has_target_filter, log_event_summary
from app.demo.tracker import SimpleTracker
from app.service_env import load_service_env

logger = logging.getLogger(__name__)
load_service_env()


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="BallShow Scoring Highlight")
    p.add_argument("--video", required=True)
    p.add_argument("--output", default=None)
    p.add_argument("--person-id", type=int, default=None, help="Only include scores by this person")
    p.add_argument("--clip-count", type=int, default=0, help="Limit highlight event count; 0 means no limit")
    p.add_argument("--pad-before", type=float, default=3.0)
    p.add_argument("--pad-after", type=float, default=2.0)
    p.add_argument("--cache-dir", default="output/cache")
    p.add_argument("--detect-only", action="store_true")
    p.add_argument("--skip-detect", action="store_true")
    p.add_argument("--log-dir", default="logs/scoring")
    p.add_argument("--made-conf-high", type=float, default=0.40)
    p.add_argument("--made-conf-med", type=float, default=0.25)
    p.add_argument(
        "--rf-api-key",
        default=os.getenv("ROBOFLOW_API_KEY"),
        help="Roboflow API key; defaults to ROBOFLOW_API_KEY environment variable",
    )
    p.add_argument("--rf-primary-model", default="basketball-xil7x/1", help="Primary model: human/ball/rim")
    p.add_argument("--rf-assist-model", default="basketball-w2xcw/1", help="Assist model: shoot/made")
    p.add_argument("--rf-confidence", type=float, default=0.3)
    p.add_argument("--reid-repo", default="../TransReID-master_clean")
    p.add_argument("--reid-config", default="../TransReID-master_clean/configs/BallShow/vit_transreid_stride_web.yml")
    p.add_argument("--reid-checkpoint", default="../TransReID-master_clean/logs/BallShow_vit_transreid_stride/transformer_160.pth")
    p.add_argument("--match-threshold", type=float, default=0.74)
    p.add_argument("--detect-interval", type=int, default=1, help="Person detection interval (frames)")
    p.add_argument("--reid-interval", type=int, default=5)
    p.add_argument("--min-crop-width", type=int, default=40)
    p.add_argument("--min-crop-height", type=int, default=60)
    p.add_argument("--min-box-area", type=float, default=4500.0)
    p.add_argument("--min-box-height-ratio", type=float, default=0.08)
    p.add_argument("--min-box-width-ratio", type=float, default=0.02)
    p.add_argument("--min-aspect-ratio", type=float, default=0.22)
    p.add_argument("--max-aspect-ratio", type=float, default=1.05)
    p.add_argument("--top-reject-ratio", type=float, default=0.10)
    p.add_argument("--upper-court-bottom-ratio", type=float, default=0.40)
    p.add_argument("--side-margin-ratio", type=float, default=0.04)
    p.add_argument("--side-reject-max-width-ratio", type=float, default=0.08)
    p.add_argument("--register-min-track-age", type=int, default=3)
    p.add_argument("--disable-play-area-filter", action="store_true")
    p.add_argument("--play-area-update-interval", type=int, default=15)
    p.add_argument("--play-area-resize-width", type=int, default=320)
    p.add_argument("--play-area-sample-start-ratio", type=float, default=0.55)
    p.add_argument("--classifier-weight", type=str, default=None)
    p.add_argument("--classifier-threshold", type=float, default=0.5)
    return p


def phase1_detect(args: argparse.Namespace) -> Path:
    if not args.rf_api_key:
        raise ValueError(
            "Missing Roboflow API key; set ROBOFLOW_API_KEY or pass --rf-api-key",
        )
    profiler = ScoringProfiler()
    detector = BasketballDetector(
        api_key=args.rf_api_key,
        primary_model=args.rf_primary_model,
        assist_model=args.rf_assist_model,
        confidence=args.rf_confidence,
    )
    _instrument_detector(detector, profiler)

    cap = cv2.VideoCapture(args.video)
    fps = cap.get(cv2.CAP_PROP_FPS) or 10.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    frames: list[FrameDetections] = []
    cache_path = _resolve_cache_path(args)

    profiler.start("total")
    started_at = time.time()
    frame_idx = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        frames.append(detector.detect_frame(frame, frame_idx))
        frame_idx += 1
        if frame_idx % 50 == 0:
            elapsed = time.time() - started_at
            logger.info("Phase1 progress: %d/%d (%.1f fps)", frame_idx, total_frames, frame_idx / max(elapsed, 1e-6))
    profiler.stop("total")
    cap.release()

    cache = DetectionCache(video=args.video, fps=float(fps), total_frames=total_frames, frames=frames)
    save_detections(cache_path, cache)
    logger.info("Phase1 finished: cache=%s size=%.2f MB", cache_path, cache_path.stat().st_size / 1024 / 1024)
    logger.info("Phase1 profiler:\n%s", profiler.report())
    return cache_path


def phase2_scoring(args: argparse.Namespace, cache_path: Path) -> None:
    """Phase2 CLI entry, kept for compatibility."""
    phase2_scoring_with_events(args, cache_path)


def phase2_scoring_with_events(args: argparse.Namespace, cache_path: Path, *, render_output: bool = True) -> list:
    """Phase2 entry that returns ScoreEvent items for Web and CLI."""
    from app.demo.scoring.scorer import ScoreEvent  # noqa: F811

    cache = load_detections(cache_path)
    logger.info("Loaded detection cache: %d frames from %s", len(cache.frames), cache_path)

    profiler = ScoringProfiler()
    person_detector = PlayerDetector()
    tracker = SimpleTracker(max_lost=30)
    registry = PersonRegistry(match_threshold=args.match_threshold)
    reid = ReIDExtractor(args.reid_repo, args.reid_config, args.reid_checkpoint)
    demo_filter = build_demo_filter(args)
    play_area_filter = build_play_area_filter(args)
    player_classifier = build_player_classifier(args)

    cap = cv2.VideoCapture(args.video)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    frame_shape = (height, width)
    scoring = ScoringContext(
        fps=cache.fps,
        conf_high=args.made_conf_high,
        conf_med=args.made_conf_med,
        target_player_id=getattr(args, "target_player_id", None),
        target_img_id=getattr(args, "target_img_id", None),
    )
    last_person_dets: list = []

    profiler.start("total")
    for frame_idx, bb_dets in enumerate(cache.frames):
        ok, frame = cap.read()
        if not ok:
            logger.warning("Video ended early at frame %d", frame_idx)
            break

        if frame_idx % args.detect_interval == 0:
            profiler.start("person_detect")
            person_dets = person_detector.detect(frame)
            profiler.stop("person_detect")
            if play_area_filter is not None:
                play_area_filter.update(frame, frame_idx)
            last_person_dets = [
                det for det in person_dets
                if demo_filter.keep_detection(det, frame_shape, play_area_filter)
            ]

        tracks = tracker.update(last_person_dets)
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        update_registry(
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

        profiler.start("scoring_rules")
        scoring.process_frame(
            bb_dets,
            registry.track_to_person,
            tracks,
            identity_lookup=resolve_identity_lookup(args),
        )
        profiler.stop("scoring_rules")

    cap.release()
    log_event_summary(scoring, logger)
    if not render_output:
        return scoring.events

    highlights = filter_target_events(scoring.highlight_events, args)
    selected_highlights = limit_score_events(highlights, args.clip_count)
    if not selected_highlights:
        profiler.stop("total")
        if has_target_filter(args):
            raise ValueError("未识别到目标球员的有效高光事件，请更换球员或素材后重试。")
        logger.info("No highlight-worthy events (strong+medium). Only audit events found.")
        logger.info("Phase2 profiler:\n%s", profiler.report())
        return filter_target_events(scoring.events, args)

    output_path = args.output or f"output/scoring_highlight{'_P' + str(args.person_id) if args.person_id else ''}.mp4"
    profiler.start("highlight_gen")
    result = generate_scoring_highlight(
        video_path=args.video,
        output_path=output_path,
        score_events=selected_highlights,
        fps=cache.fps,
        total_frames=cache.total_frames,
        person_id=args.person_id,
        pad_before_sec=args.pad_before,
        pad_after_sec=args.pad_after,
        reference_segments=getattr(args, "reference_segments", None),
    )
    profiler.stop("highlight_gen")
    profiler.stop("total")
    if args.clip_count > 0 and len(selected_highlights) != len(highlights):
        logger.info(
            "Highlight events limited by clip_count=%d: selected=%d total=%d",
            args.clip_count,
            len(selected_highlights),
            len(highlights),
        )
    logger.info(
        "Scoring highlight generated: output=%s duration=%.1fs segments=%d events=%d/%d",
        result.output_path,
        result.total_duration_sec,
        result.segment_count,
        len(selected_highlights),
        len(highlights),
    )
    logger.info("Phase2 profiler:\n%s", profiler.report())
    return filter_target_events(scoring.events, args)


def main() -> None:
    args = build_parser().parse_args()
    if args.detect_only and args.skip_detect:
        raise ValueError("--detect-only and --skip-detect cannot be used together")

    log_path = setup_scoring_logging(args.video, args.log_dir)
    logger.info("Log file: %s", log_path)
    cache_path = _resolve_cache_path(args)

    if not args.skip_detect:
        cache_path = phase1_detect(args)
    elif not cache_path.exists():
        raise FileNotFoundError(f"Cache not found: {cache_path}")

    if args.detect_only:
        return
    phase2_scoring(args, cache_path)


def _instrument_detector(detector: BasketballDetector, profiler: ScoringProfiler) -> None:
    detector._primary.infer = _wrap_infer(detector._primary.infer, profiler, "primary_model")
    detector._assist.infer = _wrap_infer(detector._assist.infer, profiler, "assist_model")


def _wrap_infer(fn: Callable[..., object], profiler: ScoringProfiler, stage: str) -> Callable[..., object]:
    def wrapped(*args: object, **kwargs: object) -> object:
        profiler.start(stage)
        try:
            return fn(*args, **kwargs)
        finally:
            profiler.stop(stage)
    return wrapped


def _resolve_cache_path(args: argparse.Namespace) -> Path:
    return make_cache_path(
        args.video,
        args.cache_dir,
        detect_interval=getattr(args, "detect_interval", 1),
    )


if __name__ == "__main__":
    main()
