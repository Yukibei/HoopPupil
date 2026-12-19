#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
REPO_ROOT="$(cd "$PROJECT_ROOT/../.." && pwd)"
LOG_DIR="$PROJECT_ROOT/logs"

mkdir -p "$LOG_DIR"

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
LOG_FILE="$LOG_DIR/ai_pose_stgcn_check_${TIMESTAMP}.log"

cd "$PROJECT_ROOT"

bash "$REPO_ROOT/scripts/frontend/test.sh" tests/poseStgcnPage.test.js tests/poseStgcnThinPage.test.js 2>&1 | tee "$LOG_FILE"
