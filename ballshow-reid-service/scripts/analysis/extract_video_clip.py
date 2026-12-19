from __future__ import annotations

import argparse
from pathlib import Path

import cv2


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="从本地视频中裁出一个时间片段。")
    parser.add_argument("--video", required=True, help="源视频路径。")
    parser.add_argument("--output", required=True, help="输出视频路径。")
    parser.add_argument("--start-sec", type=float, required=True, help="起始时间（秒）。")
    parser.add_argument("--duration-sec", type=float, required=True, help="片段时长（秒）。")
    return parser


def ensure_parent(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)


def run(args: argparse.Namespace) -> dict:
    video_path = Path(args.video).expanduser().resolve()
    output_path = Path(args.output).expanduser().resolve()
    if not video_path.is_file():
        raise FileNotFoundError(f"视频不存在: {video_path}")
    if args.duration_sec <= 0:
        raise ValueError("duration-sec 必须大于 0")

    ensure_parent(output_path)
    capture = cv2.VideoCapture(str(video_path))
    if not capture.isOpened():
        raise RuntimeError(f"无法打开视频: {video_path}")

    fps = float(capture.get(cv2.CAP_PROP_FPS) or 0.0)
    width = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
    height = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
    total_frames = int(capture.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    if fps <= 0 or width <= 0 or height <= 0:
        capture.release()
        raise RuntimeError("无法读取视频基础信息")

    start_frame = max(0, int(round(args.start_sec * fps)))
    frame_count = max(1, int(round(args.duration_sec * fps)))
    end_frame_exclusive = min(total_frames, start_frame + frame_count)

    capture.set(cv2.CAP_PROP_POS_FRAMES, start_frame)
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(output_path), fourcc, fps, (width, height))
    if not writer.isOpened():
        capture.release()
        raise RuntimeError(f"无法写入视频: {output_path}")

    written = 0
    frame_index = start_frame
    while frame_index < end_frame_exclusive:
        ok, frame = capture.read()
        if not ok:
            break
        writer.write(frame)
        written += 1
        frame_index += 1

    writer.release()
    capture.release()
    return {
        "video": str(video_path),
        "output": str(output_path),
        "fps": round(fps, 3),
        "start_sec": args.start_sec,
        "duration_sec": args.duration_sec,
        "start_frame": start_frame,
        "written_frames": written,
    }


def main() -> int:
    args = build_parser().parse_args()
    result = run(args)
    import json

    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
