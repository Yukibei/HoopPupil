from __future__ import annotations

import argparse
import logging
from dataclasses import dataclass
from pathlib import Path

import cv2

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATASET_DIR = ROOT / "data" / "datasets" / "roboflow" / "basketball-court-detection-2.v19i.yolov8"
DEFAULT_OUTPUT_DIR = ROOT / "output" / "court_keypoints" / "inspect"

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class PoseLabel:
    class_id: int
    bbox: tuple[float, float, float, float]
    keypoints: list[tuple[float, float, int]]


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Render numbered 33-keypoint court labels for manual review.")
    parser.add_argument("--dataset-dir", default=str(DEFAULT_DATASET_DIR))
    parser.add_argument("--split", choices=("train", "valid", "test"), default="train")
    parser.add_argument("--limit", type=int, default=6)
    parser.add_argument("--offset", type=int, default=0)
    parser.add_argument("--output-dir", default=str(DEFAULT_OUTPUT_DIR))
    return parser


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    args = build_parser().parse_args()
    dataset_dir = Path(args.dataset_dir).resolve()
    output_dir = Path(args.output_dir).resolve()

    label_dir = dataset_dir / args.split / "labels"
    image_dir = dataset_dir / args.split / "images"
    if not label_dir.exists() or not image_dir.exists():
        raise SystemExit(f"Dataset split not found: {label_dir}")

    label_paths = sorted(label_dir.glob("*.txt"))
    if not label_paths:
        raise SystemExit(f"No label files found in {label_dir}")

    selected = label_paths[args.offset : args.offset + args.limit]
    if not selected:
        raise SystemExit("No samples matched the requested offset/limit.")

    output_dir.mkdir(parents=True, exist_ok=True)
    rendered = 0
    for label_path in selected:
        image_path = _resolve_image_path(image_dir, label_path.stem)
        label = _parse_pose_label(label_path)
        image = cv2.imread(str(image_path))
        if image is None:
            raise SystemExit(f"Failed to load image: {image_path}")
        canvas = _draw_pose_label(image, label)
        target = output_dir / f"{label_path.stem}_inspect.jpg"
        cv2.imwrite(str(target), canvas)
        rendered += 1
        logger.info("Rendered %s", target)

    logger.info("Completed court keypoint inspection: rendered=%d output=%s", rendered, output_dir)


def _resolve_image_path(image_dir: Path, stem: str) -> Path:
    for suffix in (".jpg", ".jpeg", ".png"):
        candidate = image_dir / f"{stem}{suffix}"
        if candidate.exists():
            return candidate
    raise SystemExit(f"Image not found for label stem: {stem}")


def _parse_pose_label(label_path: Path) -> PoseLabel:
    lines = [line.strip() for line in label_path.read_text(encoding="utf-8").splitlines() if line.strip()]
    if not lines:
        raise SystemExit(f"Empty label file: {label_path}")
    if len(lines) > 1:
        logger.warning("Multiple objects found in %s, only the first one is rendered.", label_path.name)

    tokens = lines[0].split()
    if len(tokens) < 5 or (len(tokens) - 5) % 3 != 0:
        raise SystemExit(f"Invalid YOLO pose label format: {label_path}")

    class_id = int(float(tokens[0]))
    bbox = tuple(float(value) for value in tokens[1:5])
    keypoints: list[tuple[float, float, int]] = []
    for idx in range(5, len(tokens), 3):
        x = float(tokens[idx])
        y = float(tokens[idx + 1])
        visibility = int(float(tokens[idx + 2]))
        keypoints.append((x, y, visibility))
    return PoseLabel(class_id=class_id, bbox=bbox, keypoints=keypoints)


def _draw_pose_label(image, label: PoseLabel):
    height, width = image.shape[:2]
    canvas = image.copy()

    cx, cy, bw, bh = label.bbox
    x1 = int((cx - bw / 2.0) * width)
    y1 = int((cy - bh / 2.0) * height)
    x2 = int((cx + bw / 2.0) * width)
    y2 = int((cy + bh / 2.0) * height)
    cv2.rectangle(canvas, (x1, y1), (x2, y2), (0, 180, 255), 2)

    for index, (x, y, visibility) in enumerate(label.keypoints):
        px = int(round(x * width))
        py = int(round(y * height))
        if not (0 <= px < width and 0 <= py < height):
            continue
        color = _visibility_color(visibility)
        radius = 5 if visibility > 0 else 3
        cv2.circle(canvas, (px, py), radius, color, -1)
        cv2.putText(
            canvas,
            str(index),
            (px + 5, py - 5),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.45,
            color,
            1,
            cv2.LINE_AA,
        )

    legend = [
        f"class={label.class_id} keypoints={len(label.keypoints)}",
        "v=2 visible: green",
        "v=1 labeled: orange",
        "v=0 hidden/missing: gray",
    ]
    top = 24
    for text in legend:
        cv2.putText(canvas, text, (16, top), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (240, 240, 240), 2, cv2.LINE_AA)
        top += 24
    return canvas


def _visibility_color(visibility: int) -> tuple[int, int, int]:
    if visibility >= 2:
        return 60, 220, 80
    if visibility == 1:
        return 0, 180, 255
    return 140, 140, 140


if __name__ == "__main__":
    main()
