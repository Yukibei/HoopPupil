from __future__ import annotations

import argparse
import asyncio
import base64
import json
import time
from pathlib import Path
from typing import Any

import cv2
import websockets

CAPTURE_SIZE = (640, 480)
JPEG_QUALITY = 85
FRAME_TIMEOUT_SECONDS = 20.0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="将本地视频回灌到互动训练 WebSocket。")
    parser.add_argument("--video", required=True, help="待测试的视频路径。")
    parser.add_argument("--output", required=True, help="输出 JSON 结果路径。")
    parser.add_argument("--mode", default="spot_shooting", help="训练模式，默认 spot_shooting。")
    parser.add_argument("--difficulty", type=int, default=1, help="训练难度，默认 1。")
    parser.add_argument("--ws-url", default="ws://127.0.0.1:8000/training/ws", help="训练 WebSocket 地址。")
    parser.add_argument("--debug-dir", default="", help="可选，保存关键帧截图目录。")
    parser.add_argument("--frame-step", type=int, default=1, help="每隔多少帧发送 1 帧，默认 1。")
    parser.add_argument("--seek-sec", type=float, default=0.0, help="从视频第几秒开始发送，默认 0。")
    parser.add_argument("--duration-sec", type=float, default=0.0, help="发送多长时间的视频，<=0 表示到结尾。")
    return parser


def ensure_parent(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)


def encode_frame(frame_bgr) -> str:
    resized = cv2.resize(frame_bgr, CAPTURE_SIZE)
    ok, buffer = cv2.imencode(".jpg", resized, [int(cv2.IMWRITE_JPEG_QUALITY), JPEG_QUALITY])
    if not ok:
        raise RuntimeError("JPEG 编码失败")
    return f"data:image/jpeg;base64,{base64.b64encode(buffer.tobytes()).decode('ascii')}"


def save_debug_frame(debug_dir: Path | None, frame_index: int, tag: str, frame_bgr) -> str | None:
    if debug_dir is None or frame_bgr is None:
        return None
    debug_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{frame_index:05d}-{tag}.jpg"
    output_path = debug_dir / filename
    cv2.imwrite(str(output_path), frame_bgr)
    return str(output_path)


def json_clone(message: dict[str, Any]) -> dict[str, Any]:
    return json.loads(json.dumps(message, ensure_ascii=False))


async def collect_message(
    websocket,
    aggregate: dict[str, Any],
    frame_index: int,
    frame_time_ms: float,
    frame_bgr,
    debug_dir: Path | None,
) -> str:
    raw = await asyncio.wait_for(websocket.recv(), timeout=FRAME_TIMEOUT_SECONDS)
    message = json.loads(raw)
    message_type = message.get("type", "")

    if message_type == "init":
        aggregate["init"] = json_clone(message)
        return message_type

    if message_type == "hoop_auto_detected":
        aggregate["hoop_auto_detected_count"] += 1
        hoop_position = message.get("hoop_position")
        aggregate["last_hoop_position"] = hoop_position
        if aggregate["first_hoop_auto_detected"] is None:
            aggregate["first_hoop_auto_detected"] = {
                "frame_index": frame_index,
                "frame_time_ms": round(frame_time_ms, 2),
                "hoop_position": hoop_position,
                "debug_frame": save_debug_frame(debug_dir, frame_index, "hoop-auto", frame_bgr),
            }
        return message_type

    if message_type == "frame_result":
        aggregate["frame_results"] += 1
        state = message.get("state") or {}
        hoop_position = state.get("hoop_position") or message.get("hoop_position")
        if hoop_position:
            aggregate["last_hoop_position"] = hoop_position
            if aggregate["first_state_hoop_frame"] is None:
                aggregate["first_state_hoop_frame"] = {
                    "frame_index": frame_index,
                    "frame_time_ms": round(frame_time_ms, 2),
                    "hoop_position": hoop_position,
                    "debug_frame": save_debug_frame(debug_dir, frame_index, "state-hoop", frame_bgr),
                }
        if state.get("court_calibrated"):
            aggregate["court_calibrated_frames"] += 1
            if aggregate["first_court_calibrated_frame"] is None:
                aggregate["first_court_calibrated_frame"] = {
                    "frame_index": frame_index,
                    "frame_time_ms": round(frame_time_ms, 2),
                    "court_position": message.get("court_position"),
                    "debug_frame": save_debug_frame(debug_dir, frame_index, "court-calibrated", frame_bgr),
                }
        return message_type

    if message_type == "shot_result":
        aggregate["shot_results"].append({
            "frame_index": frame_index,
            "frame_time_ms": round(frame_time_ms, 2),
            "result": message.get("result"),
            "shot_stats": message.get("shot_stats"),
            "court_position": message.get("court_position"),
            "debug_frame": save_debug_frame(
                debug_dir,
                frame_index,
                f"shot-{message.get('result', 'unknown')}",
                frame_bgr,
            ),
        })
        return message_type

    if message_type == "summary":
        aggregate["summary"] = json_clone(message)
        return message_type

    aggregate["other_messages"].append(json_clone(message))
    return message_type


async def run_test(args: argparse.Namespace) -> dict[str, Any]:
    video_path = Path(args.video).expanduser().resolve()
    output_path = Path(args.output).expanduser().resolve()
    debug_dir = Path(args.debug_dir).expanduser().resolve() / video_path.stem if args.debug_dir else None
    if not video_path.is_file():
        raise FileNotFoundError(f"视频不存在: {video_path}")

    ensure_parent(output_path)
    capture = cv2.VideoCapture(str(video_path))
    if not capture.isOpened():
        raise RuntimeError(f"无法打开视频: {video_path}")

    fps = float(capture.get(cv2.CAP_PROP_FPS) or 0.0)
    total_frames = int(capture.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    duration_ms = round(total_frames / fps * 1000, 2) if fps > 0 else None
    seek_frame = 0
    end_frame_exclusive: int | None = None
    if fps > 0:
        seek_frame = max(0, int(round(args.seek_sec * fps)))
        if args.duration_sec > 0:
            end_frame_exclusive = min(
                total_frames,
                seek_frame + max(1, int(round(args.duration_sec * fps))),
            )
    if seek_frame > 0:
        capture.set(cv2.CAP_PROP_POS_FRAMES, seek_frame)

    aggregate: dict[str, Any] = {
        "video": str(video_path),
        "mode": args.mode,
        "difficulty": args.difficulty,
        "ws_url": args.ws_url,
        "video_meta": {
            "fps": round(fps, 3) if fps > 0 else None,
            "total_frames": total_frames,
            "duration_ms": duration_ms,
            "frame_step": args.frame_step,
            "seek_sec": args.seek_sec,
            "duration_sec": args.duration_sec,
            "seek_frame": seek_frame,
            "end_frame_exclusive": end_frame_exclusive,
        },
        "init": None,
        "frames_sent": 0,
        "frame_results": 0,
        "hoop_auto_detected_count": 0,
        "first_hoop_auto_detected": None,
        "first_state_hoop_frame": None,
        "last_hoop_position": None,
        "court_calibrated_frames": 0,
        "first_court_calibrated_frame": None,
        "shot_results": [],
        "summary": None,
        "other_messages": [],
    }

    started_at = time.perf_counter()
    async with websockets.connect(args.ws_url, max_size=8 * 1024 * 1024) as websocket:
        await websocket.send(json.dumps({
            "type": "start",
            "mode": args.mode,
            "difficulty": args.difficulty,
        }))
        while True:
            message_type = await collect_message(
                websocket, aggregate, -1, 0.0, None, None,
            )
            if message_type == "init":
                break

        frame_index = seek_frame
        while True:
            if end_frame_exclusive is not None and frame_index >= end_frame_exclusive:
                break
            ok, frame_bgr = capture.read()
            if not ok:
                break

            current_frame_index = frame_index
            frame_index += 1
            if current_frame_index % max(args.frame_step, 1) != 0:
                continue

            frame_time_ms = (current_frame_index / fps * 1000.0) if fps > 0 else float(current_frame_index)
            image_b64 = encode_frame(frame_bgr)
            await websocket.send(json.dumps({
                "type": "frame",
                "image": image_b64,
                "client_ts": round(frame_time_ms, 2),
            }))
            aggregate["frames_sent"] += 1

            while True:
                message_type = await collect_message(
                    websocket,
                    aggregate,
                    current_frame_index,
                    frame_time_ms,
                    frame_bgr,
                    debug_dir,
                )
                if message_type == "frame_result":
                    break

        deadline = time.perf_counter() + 2.0
        while time.perf_counter() < deadline:
            try:
                await collect_message(
                    websocket,
                    aggregate,
                    frame_index,
                    (frame_index / fps * 1000.0) if fps > 0 else float(frame_index),
                    None,
                    debug_dir,
                )
            except TimeoutError:
                break
            except asyncio.TimeoutError:
                break

        await websocket.send(json.dumps({"type": "stop"}))
        deadline = time.perf_counter() + 5.0
        while time.perf_counter() < deadline and aggregate["summary"] is None:
            try:
                await collect_message(
                    websocket,
                    aggregate,
                    frame_index,
                    (frame_index / fps * 1000.0) if fps > 0 else float(frame_index),
                    None,
                    debug_dir,
                )
            except TimeoutError:
                break
            except asyncio.TimeoutError:
                break

    capture.release()
    aggregate["elapsed_seconds"] = round(time.perf_counter() - started_at, 3)
    aggregate["made_count"] = sum(1 for item in aggregate["shot_results"] if item.get("result") == "make")
    aggregate["miss_count"] = sum(1 for item in aggregate["shot_results"] if item.get("result") == "miss")
    output_path.write_text(json.dumps(aggregate, ensure_ascii=False, indent=2), encoding="utf-8")
    return aggregate


def main() -> int:
    args = build_parser().parse_args()
    result = asyncio.run(run_test(args))
    print(json.dumps({
        "video": result["video"],
        "frames_sent": result["frames_sent"],
        "hoop_auto_detected_count": result["hoop_auto_detected_count"],
        "court_calibrated_frames": result["court_calibrated_frames"],
        "made_count": result["made_count"],
        "miss_count": result["miss_count"],
        "output": args.output,
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
