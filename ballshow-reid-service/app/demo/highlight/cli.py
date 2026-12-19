from __future__ import annotations

import argparse
import logging

from app.demo.filters import build_demo_filter, build_play_area_filter
from app.demo.highlight.service import generate_personal_highlight, list_persons
from app.demo.pipeline import run_pipeline
from app.demo.pipeline_args import build_pipeline_parser, build_player_classifier, ensure_parent_dir

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

def build_parser() -> argparse.ArgumentParser:
    parser = build_pipeline_parser(
        "BallShow Personal Highlight Generator",
        include_output=False,
        include_classifier=True,
    )
    parser.add_argument("--person-id", type=int, default=None, help="Target person ID")
    parser.add_argument("--output", default=None, help="Output highlight video path")
    parser.add_argument("--annotated-output", default="output/highlight_annotated.mp4")
    parser.add_argument("--pad-sec", type=float, default=1.0)
    parser.add_argument("--min-segment-sec", type=float, default=1.0)
    return parser

def main() -> None:
    args = build_parser().parse_args()
    ensure_parent_dir(args.annotated_output)
    demo_filter = build_demo_filter(args)
    play_area_filter = build_play_area_filter(args)
    player_classifier = build_player_classifier(args)

    logger.info("Step 1: running pipeline on %s", args.video)
    result = run_pipeline(
        args.video,
        args.annotated_output,
        args.reid_repo,
        args.reid_config,
        args.reid_checkpoint,
        detect_interval=args.detect_interval,
        reid_interval=args.reid_interval,
        match_threshold=args.match_threshold,
        min_crop_width=args.min_crop_width,
        min_crop_height=args.min_crop_height,
        demo_filter=demo_filter,
        play_area_filter=play_area_filter,
        player_classifier=player_classifier,
    )

    summaries = list_persons(result)
    print("\n=== Detected Persons ===")
    print(f"{'ID':>4} {'Duration':>10} {'Segments':>10} {'HasCrop':>8}")
    print("-" * 36)
    for summary in summaries:
        has_crop = "Yes" if summary.first_crop_saved else "No"
        print(
            f"P{summary.person_id:>3d} {summary.total_duration_sec:>9.1f}s "
            f"{summary.segment_count:>10d} {has_crop:>8}"
        )

    if args.person_id is None:
        print("\nUse --person-id <ID> to generate a highlight.")
        return

    output_path = args.output or f"output/highlight_P{args.person_id}.mp4"
    ensure_parent_dir(output_path)
    logger.info("Step 2: generating highlight for person %d", args.person_id)
    highlight = generate_personal_highlight(
        video_path=args.video,
        output_path=output_path,
        pipeline_result=result,
        person_id=args.person_id,
        pad_sec=args.pad_sec,
        min_segment_sec=args.min_segment_sec,
    )
    print("\n=== Highlight Generated ===")
    print(f"Output: {highlight.output_path}")
    print(f"Duration: {highlight.total_duration_sec:.1f}s")
    print(f"Segments: {highlight.segment_count}")

if __name__ == "__main__":
    main()
