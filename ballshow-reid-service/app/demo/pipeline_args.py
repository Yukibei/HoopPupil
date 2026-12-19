from __future__ import annotations

import argparse
import logging
from pathlib import Path

from app.classifier.predictor import PlayerClassifier

logger = logging.getLogger(__name__)

def add_reid_args(parser: argparse.ArgumentParser) -> None:
    parser.add_argument("--reid-repo", default="../TransReID-master_clean")
    parser.add_argument(
        "--reid-config",
        default="../TransReID-master_clean/configs/BallShow/vit_transreid_stride_web.yml",
    )
    parser.add_argument(
        "--reid-checkpoint",
        default="../TransReID-master_clean/logs/BallShow_vit_transreid_stride/transformer_160.pth",
    )
    parser.add_argument("--detect-interval", type=int, default=2)
    parser.add_argument("--reid-interval", type=int, default=5)
    parser.add_argument("--match-threshold", type=float, default=0.74)
    parser.add_argument("--min-crop-width", type=int, default=40)
    parser.add_argument("--min-crop-height", type=int, default=60)

def add_filter_args(parser: argparse.ArgumentParser) -> None:
    parser.add_argument("--min-box-area", type=float, default=4500.0)
    parser.add_argument("--min-box-height-ratio", type=float, default=0.12)
    parser.add_argument("--min-box-width-ratio", type=float, default=0.025)
    parser.add_argument("--min-aspect-ratio", type=float, default=0.22)
    parser.add_argument("--max-aspect-ratio", type=float, default=1.05)
    parser.add_argument("--top-reject-ratio", type=float, default=0.18)
    parser.add_argument("--upper-court-bottom-ratio", type=float, default=0.52)
    parser.add_argument("--side-margin-ratio", type=float, default=0.06)
    parser.add_argument("--side-reject-max-width-ratio", type=float, default=0.08)
    parser.add_argument("--register-min-track-age", type=int, default=3)
    parser.add_argument("--disable-play-area-filter", action="store_true")
    parser.add_argument("--play-area-update-interval", type=int, default=15)
    parser.add_argument("--play-area-resize-width", type=int, default=320)
    parser.add_argument("--play-area-sample-start-ratio", type=float, default=0.55)

def add_classifier_args(parser: argparse.ArgumentParser) -> None:
    parser.add_argument("--classifier-weight", type=str, default=None)
    parser.add_argument("--classifier-threshold", type=float, default=0.5)

def build_pipeline_parser(
    description: str,
    *,
    include_output: bool = True,
    include_classifier: bool = True,
) -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument("--video", required=True)
    if include_output:
        parser.add_argument("--output", default="output/demo_result.mp4")
    add_reid_args(parser)
    add_filter_args(parser)
    if include_classifier:
        add_classifier_args(parser)
    return parser

def build_player_classifier(args: argparse.Namespace) -> PlayerClassifier | None:
    if not getattr(args, "classifier_weight", None):
        return None
    classifier = PlayerClassifier(
        weight_path=args.classifier_weight,
        threshold=args.classifier_threshold,
    )
    logger.info("Player classifier loaded: %s", args.classifier_weight)
    return classifier

def ensure_parent_dir(path_str: str) -> None:
    Path(path_str).parent.mkdir(parents=True, exist_ok=True)
