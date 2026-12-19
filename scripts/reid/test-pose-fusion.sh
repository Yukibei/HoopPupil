#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
REID_DIR="$PROJECT_ROOT/ballshow-reid-service"

source "$PROJECT_ROOT/scripts/lib/reid-uv.sh"

ballshow_ensure_reid_requirements "$REID_DIR" fastapi
ballshow_run_reid_module "$REID_DIR" unittest discover -s tests/pose_video -p 'test_joint_context*.py' -v
ballshow_run_reid_module "$REID_DIR" unittest discover -s tests -p 'test_video_action_selection.py' -v
ballshow_run_reid_script "$REID_DIR" test_video_action_selection_scale.py
