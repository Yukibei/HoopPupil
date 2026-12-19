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
from app.training.engine import TrainingEngine
from app.training.schemas import TrainingMode

TRAINING_SIZE = (640, 480)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="离线追踪训练视频里的 ball/rim/shot 状态机。")
    parser.add_argument("--video", required=True, help="视频路径。")
    parser.add_argument("--output", required=True, help="输出 JSON 路径。")
    parser.add_argument("--frame-step", type=int, default=1, help="每隔多少帧处理 1 帧。")
    parser.add_argument("--confidence", type=float, default=0.35, help="Roboflow 基础阈值。")
    return parser


def ensure_parent(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)


def normalize_rims(rims: list, frame_h: int, frame_w: int) -> list[dict[str, float]]:
    normalized: list[dict[str, float]] = []
    for rim in rims:
        normalized.append({
            "x": float(rim.x) / float(frame_w),
            "y": float(rim.y) / float(frame_h),
            "width": float(rim.width) / float(frame_w),
            "height": float(rim.height) / float(frame_h),
            "confidence": float(rim.confidence),
        })
    return normalized


def ball_center(ball_bbox: dict[str, Any] | None) -> dict[str, float] | None:
    if ball_bbox is None:
        return None
    return {
        "x": round(float(ball_bbox["x"]) + float(ball_bbox["w"]) / 2.0, 4),
        "y": round(float(ball_bbox["y"]) + float(ball_bbox["h"]) / 2.0, 4),
    }


def serialize_attempt(attempt) -> dict[str, Any] | None:
    if attempt is None:
        return None
    payload: dict[str, Any] = {
        "result": attempt.result,
        "arc_height": round(float(attempt.arc_height), 4),
        "distance_zone": attempt.distance_zone,
        "trajectory_points": len(attempt.trajectory),
    }
    if attempt.release_point is not None:
        payload["release_point"] = {
            "x": round(float(attempt.release_point["x"]), 4),
            "y": round(float(attempt.release_point["y"]), 4),
        }
    if attempt.peak_point is not None:
        payload["peak_point"] = {
            "x": round(float(attempt.peak_point["x"]), 4),
            "y": round(float(attempt.peak_point["y"]), 4),
        }
    return payload


def serialize_event(
    frame_index: int,
    now_sec: float,
    engine: TrainingEngine,
    full,
    ball_bbox: dict[str, Any] | None,
    result: str | None,
    source: str,
    court_position: dict[str, Any] | None,
) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "frame_index": frame_index,
        "time_sec": round(now_sec, 3),
        "shot_phase": engine.shot_phase,
        "result": result,
        "result_source": source,
        "ball_center": ball_center(ball_bbox),
        "hoop_position": engine.state.hoop_position,
        "court_calibrated": engine.state.court_calibrated,
        "court_position": court_position,
        "tracker_stats": engine.get_shot_stats(),
        "last_attempt": serialize_attempt(engine.last_shot_attempt),
    }
    if full is not None:
        payload["detections"] = {
            "balls": len(full.balls),
            "rims": len(full.rims),
            "mades": len(full.mades),
            "shoots": len(full.shoots),
            "has_made": bool(full.has_made),
        }
    return payload


def run(args: argparse.Namespace) -> dict[str, Any]:
    video_path = Path(args.video).expanduser().resolve()
    output_path = Path(args.output).expanduser().resolve()
    if not video_path.is_file():
        raise FileNotFoundError(f"视频不存在: {video_path}")

    detector = RoboflowBallDetector(confidence=args.confidence, detect_every_n=1)
    if not detector.available:
        raise RuntimeError("RoboflowBallDetector 当前不可用")

    capture = cv2.VideoCapture(str(video_path))
    if not capture.isOpened():
        raise RuntimeError(f"无法打开视频: {video_path}")

    fps = float(capture.get(cv2.CAP_PROP_FPS) or 0.0)
    total_frames = int(capture.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    engine = TrainingEngine()
    engine.start_session(TrainingMode.SPOT_SHOOTING, difficulty=1)
    engine.set_court_aware_enabled(True)

    frames: list[dict[str, Any]] = []
    events: list[dict[str, Any]] = []
    frame_index = 0

    while True:
        ok, frame_bgr = capture.read()
        if not ok:
            break
        current_frame_index = frame_index
        frame_index += 1
        if current_frame_index % max(args.frame_step, 1) != 0:
            continue

        now_sec = (current_frame_index / fps) if fps > 0 else float(current_frame_index)
        training_bgr = cv2.resize(frame_bgr, TRAINING_SIZE)
        full = detector.detect_full(training_bgr)
        ball_bbox = detector.last_ball_result

        if full is not None and full.rims:
            rim_payload = normalize_rims(full.rims, training_bgr.shape[0], training_bgr.shape[1])
            rim_detections = []
            for rim in rim_payload:
                rim_detections.append(type("RimBox", (), rim)())
            engine.update_hoop_from_rim(rim_detections)

        made_signal_result = None
        if full is not None and full.has_made:
            made_signal_result = engine.report_made_signal(now=now_sec)

        phase_before = engine.shot_phase
        state, _, result, _, court_position = engine.process_frame(
            [],
            ball_bbox,
            frame=training_bgr,
            frame_time_sec=now_sec,
        )
        result_source = "tracker"
        if made_signal_result is not None and result is None:
            result = made_signal_result
        if made_signal_result is not None and result == made_signal_result:
            result_source = "made_signal"

        frame_payload = {
            "frame_index": current_frame_index,
            "time_sec": round(now_sec, 3),
            "shot_phase_before": phase_before,
            "shot_phase_after": engine.shot_phase,
            "ball_center": ball_center(ball_bbox),
            "hoop_position": state.hoop_position,
            "court_calibrated": state.court_calibrated,
            "court_position": court_position,
            "result": result,
        }
        if full is not None:
            frame_payload["detections"] = {
                "balls": len(full.balls),
                "rims": len(full.rims),
                "mades": len(full.mades),
                "shoots": len(full.shoots),
                "has_made": bool(full.has_made),
            }
        frames.append(frame_payload)

        phase_after = engine.shot_phase
        if result is not None or phase_before != phase_after:
            events.append(
                serialize_event(
                    current_frame_index,
                    now_sec,
                    engine,
                    full,
                    ball_bbox,
                    result,
                    result_source,
                    court_position,
                )
            )

    capture.release()
    shot_stats = engine.get_shot_stats()
    payload = {
        "video": str(video_path),
        "confidence": args.confidence,
        "frame_step": args.frame_step,
        "video_meta": {
            "fps": round(fps, 3) if fps > 0 else None,
            "total_frames": total_frames,
        },
        "summary": {
            "total_shots": shot_stats["total_shots"],
            "makes": shot_stats["makes"],
            "misses": shot_stats["misses"],
            "final_phase": engine.shot_phase,
            "final_hoop_position": engine.state.hoop_position,
        },
        "events": events,
        "frames": frames,
    }
    ensure_parent(output_path)
    output_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return payload


def main() -> int:
    args = build_parser().parse_args()
    payload = run(args)
    print(json.dumps(payload["summary"], ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
