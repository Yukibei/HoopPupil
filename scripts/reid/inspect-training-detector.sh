#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
REID_DIR="$PROJECT_ROOT/ballshow-reid-service"

VIDEO_PATH="${1:-$PROJECT_ROOT/参考项目/测试材料/投篮视频.mp4}"
TIMESTAMP_SEC="${2:-7.8}"
OUTPUT_PATH="${3:-$PROJECT_ROOT/logs/training-detector-inspect.json}"
CONFIDENCE="${BALLSHOW_TRAINING_DETECTOR_CONFIDENCE:-0.3}"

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
ballshow_run_reid_script "$REID_DIR" scripts/analysis/inspect_training_detector.py \
    --video "$(ballshow_to_python_path "$VIDEO_PATH")" \
    --timestamp-sec "$TIMESTAMP_SEC" \
    --output "$(ballshow_to_python_path "$OUTPUT_PATH")" \
    --confidence "$CONFIDENCE"
