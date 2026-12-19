#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
REID_DIR="$PROJECT_ROOT/ballshow-reid-service"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/reid-test-training-backend.log"

source "$PROJECT_ROOT/scripts/lib/reid-uv.sh"

mkdir -p "$LOG_DIR"
ballshow_ensure_reid_requirements "$REID_DIR" fastapi

{
    echo "[INFO] Running training backend tests at $(date '+%Y-%m-%d %H:%M:%S')"
    ballshow_run_reid_module "$REID_DIR" unittest discover -s tests -p 'test_training_websocket_color_pipeline.py' -v
    ballshow_run_reid_module "$REID_DIR" unittest discover -s tests -p 'test_training_roboflow_detector.py' -v
    ballshow_run_reid_module "$REID_DIR" unittest discover -s tests -p 'test_training_enhanced_ball_detector.py' -v
    ballshow_run_reid_module "$REID_DIR" unittest discover -s tests -p 'test_training_court_aware_projection.py' -v
    ballshow_run_reid_module "$REID_DIR" unittest discover -s tests -p 'test_training_shot_tracker.py' -v
    ballshow_run_reid_module "$REID_DIR" unittest discover -s tests -p 'test_training_shot_tracking_guards.py' -v
} 2>&1 | tee "$LOG_FILE"
