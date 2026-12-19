"""Whisper 自动字幕最小调试入口。"""

from __future__ import annotations

import argparse
import sys
import traceback
from pathlib import Path

SERVICE_ROOT = Path(__file__).resolve().parents[1]
if str(SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVICE_ROOT))

from app.clip.subtitle_asr import transcribe_subtitle_segments


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="调试 Whisper 自动字幕转写")
    parser.add_argument("--input", required=True, help="输入视频路径")
    parser.add_argument("--model", default="", help="Whisper 模型名或模型路径；留空时走服务默认值")
    parser.add_argument("--language", default="zh", help="字幕语言配置")
    parser.add_argument("--device", default="cpu", help="asr_device 配置")
    return parser


def _resolve_input_path(raw_input: str) -> Path:
    normalized = raw_input.strip()
    if normalized.startswith("/mnt/") and len(normalized) > 6:
        drive_letter = normalized[5].upper()
        remainder = normalized[6:].lstrip("/").replace("/", "\\")
        normalized = f"{drive_letter}:\\{remainder}"
    return Path(normalized).expanduser().resolve()


def main() -> int:
    args = _build_parser().parse_args()
    config = {
        "language": args.language,
        "asr_device": args.device,
    }
    if args.model.strip():
        config["asr_model"] = args.model.strip()
    input_path = _resolve_input_path(args.input)
    print(f"[DEBUG] input={input_path}")
    print(f"[DEBUG] config={config}")

    try:
        segments = transcribe_subtitle_segments(input_path, config)
    except Exception as exc:  # pragma: no cover - 调试入口
        print(f"[ERROR] {type(exc).__name__}: {exc}")
        print(traceback.format_exc())
        return 1

    print(f"[OK] segments={len(segments)}")
    for index, segment in enumerate(segments[:5], start=1):
        print(f"[SEGMENT {index}] {segment.start_sec:.2f}-{segment.end_sec:.2f} {segment.text}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
