#!/bin/bash
# ============================================================
# BallShow mobile basketball player detail page tests
# Output: logs/mobile-test-basketball-player-detail.log
# ============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
MOBILE_DIR="$PROJECT_ROOT/ballshow-mobile"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/mobile-test-basketball-player-detail.log"
TEST_FILE="$MOBILE_DIR/tests/basketball/player-detail-page.test.mjs"

. "$PROJECT_ROOT/scripts/lib/node-cli.sh"

mkdir -p "$LOG_DIR"
cd "$MOBILE_DIR"

ballshow_require_node

echo "[INFO] Running mobile basketball player detail page tests..." | tee "$LOG_FILE"

if ballshow_is_wsl; then
    MOBILE_DIR_WIN="$(wslpath -w "$MOBILE_DIR")"
    TEST_FILE_WIN="$(wslpath -w "$TEST_FILE")"
    cmd.exe /c "cd /d $MOBILE_DIR_WIN && node $TEST_FILE_WIN" 2>&1 | tee -a "$LOG_FILE"
else
    node "$TEST_FILE" 2>&1 | tee -a "$LOG_FILE"
fi
