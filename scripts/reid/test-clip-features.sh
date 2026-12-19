#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
REID_DIR="$PROJECT_ROOT/ballshow-reid-service"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/reid-test-clip-features.log"
source "$PROJECT_ROOT/scripts/lib/reid-uv.sh"

mkdir -p "$LOG_DIR"

ballshow_ensure_reid_requirements "$REID_DIR" fastapi

{
    echo "[INFO] Running clip feature tests at $(date '+%Y-%m-%d %H:%M:%S')"
    ballshow_run_reid_module "$REID_DIR" unittest discover -s tests -p 'test_clip_features.py'
} 2>&1 | tee "$LOG_FILE"