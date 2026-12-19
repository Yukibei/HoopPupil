from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.court.support.annotations import load_shot_annotations_csv


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Check normalized shot annotation loading results.")
    parser.add_argument(
        "--annotations",
        default="data/annotations/shot_events_nba_v1_shotmap.csv",
        help="Path to shot annotation CSV.",
    )
    parser.add_argument("--limit", type=int, default=8, help="How many samples to print.")
    return parser


def main() -> None:
    args = build_parser().parse_args()
    annotation_path = Path(args.annotations).resolve()
    if not annotation_path.exists():
        raise SystemExit(f"Annotation CSV not found: {annotation_path}")

    content = annotation_path.read_bytes()
    annotations = load_shot_annotations_csv(content)
    print(f"path={annotation_path}")
    print(f"count={len(annotations)}")
    print("samples:")
    for item in annotations[: args.limit]:
        print(
            f"- {item.shot_id} frame={item.release_frame_idx} made={int(item.made)} "
            f"type={item.shot_type} notes={item.notes!r}"
        )


if __name__ == "__main__":
    main()
