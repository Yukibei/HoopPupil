#!/bin/bash
# ============================================================
# BallShow mobile basketball detail page test suite
# Output: logs/mobile-test-basketball-detail-pages.log
# ============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/mobile-test-basketball-detail-pages.log"

mkdir -p "$LOG_DIR"

echo "[INFO] Running mobile basketball detail page test suite..." | tee "$LOG_FILE"

bash "$SCRIPT_DIR/test-basketball-team-detail.sh" 2>&1 | tee -a "$LOG_FILE"
bash "$SCRIPT_DIR/test-basketball-player-detail.sh" 2>&1 | tee -a "$LOG_FILE"
bash "$SCRIPT_DIR/test-basketball-match-detail.sh" 2>&1 | tee -a "$LOG_FILE"

echo "[INFO] Mobile basketball detail page test suite passed." | tee -a "$LOG_FILE"
