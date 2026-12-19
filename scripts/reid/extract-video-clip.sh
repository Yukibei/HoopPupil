#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
REID_DIR="$PROJECT_ROOT/ballshow-reid-service"

VIDEO_PATH="${1:-$PROJECT_ROOT/参考项目/测试材料/投篮视频.mp4}"
OUTPUT_PATH="${2:-$PROJECT_ROOT/logs/test-clips/extracted.mp4}"
START_SEC="${3:-0}"
DURATION_SEC="${4:-4}"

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
ballshow_run_reid_script "$REID_DIR" scripts/analysis/extract_video_clip.py \
    --video "$(ballshow_to_python_path "$VIDEO_PATH")" \
    --output "$(ballshow_to_python_path "$OUTPUT_PATH")" \
    --start-sec "$START_SEC" \
    --duration-sec "$DURATION_SEC"
