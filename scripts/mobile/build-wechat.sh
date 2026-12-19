#!/bin/bash
# ============================================================
# BallShow mobile WeChat Mini Program build script
# Output: logs/mobile-build-wechat.log
# ============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
MOBILE_DIR="$PROJECT_ROOT/ballshow-mobile"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/mobile-build-wechat.log"
UNI_BIN="$MOBILE_DIR/node_modules/.bin/uni"

. "$PROJECT_ROOT/scripts/lib/node-cli.sh"

mkdir -p "$LOG_DIR"
cd "$MOBILE_DIR"

ballshow_require_node

if [ ! -d "node_modules" ]; then
    echo "[ERROR] node_modules not found. Run ./scripts/start-mobile.sh first."
    exit 1
fi

if [ ! -x "$UNI_BIN" ]; then
    echo "[ERROR] Missing uni executable: $UNI_BIN"
    exit 1
fi

echo "[INFO] Running WeChat Mini Program build..." | tee "$LOG_FILE"
ballshow_run_node_cli "$MOBILE_DIR" "node_modules/.bin/uni" build -p mp-weixin 2>&1 | tee -a "$LOG_FILE"
