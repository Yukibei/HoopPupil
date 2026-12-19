#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
REID_DIR="$PROJECT_ROOT/ballshow-reid-service"

VIDEO_PATH="${1:-$PROJECT_ROOT/logs/test-clips/投篮视频_6s_10s.mp4}"
OUTPUT_PATH="${2:-$PROJECT_ROOT/logs/training-shot-trace.json}"
FRAME_STEP="${BALLSHOW_TRAINING_TRACE_FRAME_STEP:-1}"
CONFIDENCE="${BALLSHOW_TRAINING_TRACE_CONFIDENCE:-0.35}"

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

ballshow_ensure_reid_requirements "$REID_DIR" cv2
ballshow_run_reid_script "$REID_DIR" scripts/analysis/trace_training_shot_video.py \
    --video "$(ballshow_to_python_path "$VIDEO_PATH")" \
    --output "$(ballshow_to_python_path "$OUTPUT_PATH")" \
    --frame-step "$FRAME_STEP" \
    --confidence "$CONFIDENCE"
