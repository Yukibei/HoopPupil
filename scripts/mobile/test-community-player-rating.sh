#!/bin/bash
# ============================================================
# BallShow mobile community player rating tests
# Output: logs/mobile-test-community-player-rating.log
# ============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
MOBILE_DIR="$PROJECT_ROOT/ballshow-mobile"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/mobile-test-community-player-rating.log"
TEST_FILE="$MOBILE_DIR/tests/community/player-rating.test.ts"
TMP_DIR="$MOBILE_DIR/.tmp/community-player-rating-test"
TEST_FILE_REL="tests/community/player-rating.test.ts"
TMP_DIR_REL=".tmp/community-player-rating-test"

. "$PROJECT_ROOT/scripts/lib/node-cli.sh"

mkdir -p "$LOG_DIR"
cd "$MOBILE_DIR"

ballshow_require_node

echo "[INFO] Running mobile community player rating tests..." | tee "$LOG_FILE"
mkdir -p "$TMP_DIR"

ballshow_run_node_cli "$MOBILE_DIR" "node_modules/.bin/tsc" \
    --outDir "$TMP_DIR_REL" \
    --module NodeNext \
    --moduleResolution NodeNext \
    --target ES2022 \
    --lib ES2020,DOM \
    --types vite/client,@dcloudio/types \
    --pretty false \
    --skipLibCheck \
    "env.d.ts" \
    "$TEST_FILE_REL" 2>&1 | tee -a "$LOG_FILE"

COMPILED_TEST_FILE="$TMP_DIR/tests/community/player-rating.test.js"

if ballshow_is_wsl; then
    MOBILE_DIR_WIN="$(wslpath -w "$MOBILE_DIR")"
    COMPILED_TEST_FILE_WIN="$(wslpath -w "$COMPILED_TEST_FILE")"
    cmd.exe /c "cd /d $MOBILE_DIR_WIN && node $COMPILED_TEST_FILE_WIN" 2>&1 | tee -a "$LOG_FILE"
else
    node "$COMPILED_TEST_FILE" 2>&1 | tee -a "$LOG_FILE"
fi
