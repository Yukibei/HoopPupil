from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

import cv2

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.training.ball_detector_roboflow import RoboflowBallDetector

TRAINING_SIZE = (640, 480)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="检查训练检测器在原始帧与训练帧上的输出差异。")
    parser.add_argument("--video", required=True, help="视频路径。")
    parser.add_argument("--timestamp-sec", type=float, required=True, help="取帧时间点，单位秒。")
    parser.add_argument("--output", required=True, help="输出 JSON 路径。")
    parser.add_argument("--confidence", type=float, default=0.3, help="Roboflow 检测阈值。")
    return parser


def ensure_parent(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)


def seek_frame(video_path: Path, timestamp_sec: float):
    capture = cv2.VideoCapture(str(video_path))
    if not capture.isOpened():
        raise RuntimeError(f"无法打开视频: {video_path}")
    capture.set(cv2.CAP_PROP_POS_MSEC, timestamp_sec * 1000.0)
    ok, frame = capture.read()
    capture.release()
    if not ok or frame is None:
        raise RuntimeError(f"无法在 {timestamp_sec:.3f}s 读取视频帧")
    return frame


def detection_summary(detections) -> dict[str, Any]:
    if detections is None:
        return {
            "available": False,
            "balls": [],
            "rims": [],
            "shoots": [],
            "mades": [],
        }
    return {
        "available": True,
        "balls": [serialize_detection(item) for item in detections.balls],
        "rims": [serialize_detection(item) for item in detections.rims],
        "shoots": [serialize_detection(item) for item in detections.shoots],
        "mades": [serialize_detection(item) for item in detections.mades],
        "has_made": detections.has_made,
    }


def serialize_detection(item) -> dict[str, float | str]:
    return {
        "class_name": item.class_name,
        "confidence": round(float(item.confidence), 4),
        "x": round(float(item.x), 2),
        "y": round(float(item.y), 2),
        "width": round(float(item.width), 2),
        "height": round(float(item.height), 2),
        "x1": round(float(item.x1), 2),
        "y1": round(float(item.y1), 2),
        "x2": round(float(item.x2), 2),
        "y2": round(float(item.y2), 2),
    }


def run(args: argparse.Namespace) -> dict[str, Any]:
    video_path = Path(args.video).expanduser().resolve()
    output_path = Path(args.output).expanduser().resolve()
    if not video_path.is_file():
        raise FileNotFoundError(f"视频不存在: {video_path}")

    frame_bgr = seek_frame(video_path, args.timestamp_sec)
    training_bgr = cv2.resize(frame_bgr, TRAINING_SIZE)
    original_rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
    training_rgb = cv2.cvtColor(training_bgr, cv2.COLOR_BGR2RGB)

    detector = RoboflowBallDetector(confidence=args.confidence, detect_every_n=1)
    if not detector.available:
        raise RuntimeError("RoboflowBallDetector 当前不可用，无法诊断")

    original_bgr_result = detector.detect_full(frame_bgr)
    detector.reset()
    training_bgr_result = detector.detect_full(training_bgr)
    detector.reset()
    original_rgb_result = detector.detect_full(original_rgb)
    detector.reset()
    training_rgb_result = detector.detect_full(training_rgb)

    payload = {
        "video": str(video_path),
        "timestamp_sec": args.timestamp_sec,
        "confidence": args.confidence,
        "original_shape": list(frame_bgr.shape),
        "training_shape": list(training_bgr.shape),
        "original_bgr": detection_summary(original_bgr_result),
        "training_bgr": detection_summary(training_bgr_result),
        "original_rgb": detection_summary(original_rgb_result),
        "training_rgb": detection_summary(training_rgb_result),
    }
    ensure_parent(output_path)
    output_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return payload


def main() -> int:
    args = build_parser().parse_args()
    payload = run(args)
    print(json.dumps(payload, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
