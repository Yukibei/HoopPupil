#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
REID_DIR="$PROJECT_ROOT/ballshow-reid-service"

VIDEO_PATH="${1:-$PROJECT_ROOT/参考项目/测试材料/投篮视频.mp4}"
API_VERSION="${BALLSHOW_COURT_ANALYZE_API_VERSION:-v2}"
FRAME_INTERVAL="${BALLSHOW_COURT_ANALYZE_FRAME_INTERVAL:-5}"
COURT_TYPE="${BALLSHOW_COURT_ANALYZE_COURT_TYPE:-indoor}"
COURT_SIDE="${BALLSHOW_COURT_ANALYZE_COURT_SIDE:-auto}"
SERVICE_URL="${BALLSHOW_COURT_ANALYZE_SERVICE_URL:-http://127.0.0.1:8000}"
OUTPUT_DIR="${BALLSHOW_COURT_ANALYZE_OUTPUT_DIR:-$REID_DIR/output/court}"
LOG_DIR="${BALLSHOW_COURT_ANALYZE_LOG_DIR:-$PROJECT_ROOT/logs/court}"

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
OUTPUT_DIR="$(resolve_project_path "$OUTPUT_DIR")"
LOG_DIR="$(resolve_project_path "$LOG_DIR")"

ballshow_ensure_reid_requirements "$REID_DIR" requests
ballshow_run_reid_script "$REID_DIR" scripts/invoke_court_analyze.py \
    --video "$(ballshow_to_python_path "$VIDEO_PATH")" \
    --service-url "$SERVICE_URL" \
    --api-version "$API_VERSION" \
    --frame-interval "$FRAME_INTERVAL" \
    --court-type "$COURT_TYPE" \
    --court-side "$COURT_SIDE" \
    --output-dir "$(ballshow_to_python_path "$OUTPUT_DIR")" \
    --log-dir "$(ballshow_to_python_path "$LOG_DIR")"
