#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
REID_DIR="$PROJECT_ROOT/ballshow-reid-service"

VIDEO_PATH="${1:-$PROJECT_ROOT/参考项目/测试材料/投篮视频.mp4}"
OUTPUT_PATH="${2:-$PROJECT_ROOT/logs/training-ws-test.json}"
MODE="${BALLSHOW_TRAINING_WS_MODE:-spot_shooting}"
WS_URL="${BALLSHOW_TRAINING_WS_URL:-ws://127.0.0.1:8000/training/ws}"
DEBUG_DIR="${BALLSHOW_TRAINING_WS_DEBUG_DIR:-$PROJECT_ROOT/logs/training-ws-debug}"
FRAME_STEP="${BALLSHOW_TRAINING_WS_FRAME_STEP:-1}"
SEEK_SEC="${BALLSHOW_TRAINING_WS_SEEK_SEC:-0}"
DURATION_SEC="${BALLSHOW_TRAINING_WS_DURATION_SEC:-0}"

source "$PROJECT_ROOT/scripts/lib/reid-uv.sh"

resolve_project_path() {
    local raw_path="$1"
    case "$raw_path" in
        [A-Za-z]:\\*|/*)
            printf '%s\n' "$raw_path"
            ;;
        *)
            printf '%s\n' "$PROJECT_ROOT/$raw_path"
            ;;
    esac
}

VIDEO_PATH="$(resolve_project_path "$VIDEO_PATH")"
OUTPUT_PATH="$(resolve_project_path "$OUTPUT_PATH")"
DEBUG_DIR="$(resolve_project_path "$DEBUG_DIR")"

ballshow_ensure_reid_requirements "$REID_DIR" websockets
ballshow_run_reid_script "$REID_DIR" scripts/analysis/test_training_ws_video.py \
    --video "$(ballshow_to_python_path "$VIDEO_PATH")" \
    --output "$(ballshow_to_python_path "$OUTPUT_PATH")" \
    --mode "$MODE" \
    --ws-url "$WS_URL" \
    --debug-dir "$(ballshow_to_python_path "$DEBUG_DIR")" \
    --frame-step "$FRAME_STEP" \
    --seek-sec "$SEEK_SEC" \
    --duration-sec "$DURATION_SEC"
