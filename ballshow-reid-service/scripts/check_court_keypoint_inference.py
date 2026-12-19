from __future__ import annotations

import argparse
import csv
import json
import sys
from dataclasses import asdict, dataclass
from datetime import datetime
from pathlib import Path

import cv2

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.court.calibrator import CourtCalibrator
from app.court.keypoint_model import resolve_keypoint_model_path
from app.court.support.calibration.candidates import build_candidate_frame_indices
from app.court.support.calibration.keypoint_detector import CourtKeypointDetector

DEFAULT_OUTPUT_DIR = ROOT / "output" / "court_keypoints" / "debug"


@dataclass(frozen=True)
class FrameDiagnostic:
    frame_idx: int
    time_sec: float
    visible_keypoint_count: int
    auto_source: str | None
    auto_success: bool
    inlier_ratio: float
    reprojection_error: float | None
    output_image: str


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Inspect court keypoint inference on sampled video frames.")
    parser.add_argument("--video", required=True, help="Video path to inspect.")
    parser.add_argument("--search-seconds", type=float, default=8.0)
    parser.add_argument("--max-samples", type=int, default=8)
    parser.add_argument("--conf-threshold", type=float, default=0.25)
    parser.add_argument("--output-dir", default=str(DEFAULT_OUTPUT_DIR))
    return parser


def main() -> None:
    args = build_parser().parse_args()
    video_path = Path(args.video).resolve()
    if not video_path.exists():
        raise SystemExit(f"Video not found: {video_path}")

    output_dir = Path(args.output_dir).resolve() / video_path.stem / datetime.now().strftime("%Y%m%d_%H%M%S")
    output_dir.mkdir(parents=True, exist_ok=True)

    resolution = resolve_keypoint_model_path(service_root=ROOT, allow_latest_best=True)
    summary: dict[str, object] = {
        "video": str(video_path),
        "model_path": str(resolution.path) if resolution.path is not None else None,
        "model_source": resolution.source,
        "model_message": resolution.message,
        "candidates": [str(path) for path in resolution.candidates],
        "frames": [],
    }
    if resolution.path is None:
        _write_summary(output_dir, summary)
        print(json.dumps(summary, ensure_ascii=False, indent=2))
        raise SystemExit(2)

    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise SystemExit(f"Unable to open video: {video_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    indices = build_candidate_frame_indices(
        total_frames=total_frames,
        fps=fps,
        search_seconds=args.search_seconds,
        max_samples=args.max_samples,
    )

    detector = CourtKeypointDetector(model_path=resolution.path, conf_threshold=args.conf_threshold)
    calibrator = CourtCalibrator()
    diagnostics: list[FrameDiagnostic] = []
    for frame_idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
        ok, frame = cap.read()
        if not ok or frame is None:
            continue

        prediction = detector.predict(frame)
        visible_points = prediction.visible_points if prediction is not None else []
        calibration = calibrator.calibrate_auto(frame)
        image_name = f"frame_{frame_idx:05d}_k{len(visible_points)}_{calibration.source or 'none'}.jpg"
        image_path = output_dir / image_name
        rendered = _render_frame(frame, visible_points, frame_idx=frame_idx, fps=fps, calibration=calibration.source)
        cv2.imwrite(str(image_path), rendered)
        diagnostics.append(
            FrameDiagnostic(
                frame_idx=frame_idx,
                time_sec=frame_idx / fps if fps > 0 else 0.0,
                visible_keypoint_count=len(visible_points),
                auto_source=calibration.source,
                auto_success=calibration.success,
                inlier_ratio=calibration.inlier_ratio,
                reprojection_error=calibration.reprojection_error,
                output_image=image_name,
            )
        )

    cap.release()
    summary["frames"] = [asdict(item) for item in diagnostics]
    summary["max_visible_keypoints"] = max((item.visible_keypoint_count for item in diagnostics), default=0)
    summary["sample_count"] = len(diagnostics)
    _write_summary(output_dir, summary)
    _write_csv(output_dir, diagnostics)
    print(json.dumps(summary, ensure_ascii=False, indent=2))


def _render_frame(frame, visible_points: list[tuple[float, float]], frame_idx: int, fps: float, calibration: str | None):
    canvas = frame.copy()
    for index, (x, y) in enumerate(visible_points):
        px = int(round(x))
        py = int(round(y))
        cv2.circle(canvas, (px, py), 6, (60, 220, 80), -1)
        cv2.putText(canvas, str(index), (px + 4, py - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (20, 20, 20), 2)
        cv2.putText(canvas, str(index), (px + 4, py - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (240, 240, 240), 1)

    labels = [
        f"frame={frame_idx}",
        f"time_sec={frame_idx / fps:.2f}" if fps > 0 else f"frame={frame_idx}",
        f"visible_keypoints={len(visible_points)}",
        f"auto_source={calibration or 'none'}",
    ]
    top = 28
    for text in labels:
        cv2.putText(canvas, text, (18, top), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (16, 16, 16), 3)
        cv2.putText(canvas, text, (18, top), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (245, 245, 245), 1)
        top += 28
    return canvas


def _write_summary(output_dir: Path, summary: dict[str, object]) -> None:
    (output_dir / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")


def _write_csv(output_dir: Path, diagnostics: list[FrameDiagnostic]) -> None:
    with (output_dir / "frames.csv").open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(
            [
                "frame_idx",
                "time_sec",
                "visible_keypoint_count",
                "auto_source",
                "auto_success",
                "inlier_ratio",
                "reprojection_error",
                "output_image",
            ]
        )
        for item in diagnostics:
            writer.writerow(
                [
                    item.frame_idx,
                    f"{item.time_sec:.3f}",
                    item.visible_keypoint_count,
                    item.auto_source or "",
                    str(item.auto_success).lower(),
                    f"{item.inlier_ratio:.4f}",
                    "" if item.reprojection_error is None else f"{item.reprojection_error:.6f}",
                    item.output_image,
                ]
            )


if __name__ == "__main__":
    main()


