#!/bin/bash
# ============================================================
# BallShow mobile type-check script
# Output: logs/mobile-type-check.log
# ============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
MOBILE_DIR="$PROJECT_ROOT/ballshow-mobile"
LOG_DIR="$PROJECT_ROOT/logs"
TYPE_CHECK_BIN="$MOBILE_DIR/node_modules/.bin/vue-tsc"
RELEASE_CHECK_BIN="$PROJECT_ROOT/scripts/mobile/check-release-readiness.cjs"
MANIFEST_FILE="$MOBILE_DIR/src/manifest.json"
PAGES_FILE="$MOBILE_DIR/src/pages.json"
PACKAGE_FILE="$MOBILE_DIR/package.json"
PRODUCTION_ENV_FILE="$MOBILE_DIR/.env.production"

. "$PROJECT_ROOT/scripts/lib/node-cli.sh"

mkdir -p "$LOG_DIR"
cd "$MOBILE_DIR"

ballshow_require_node

if [ ! -d "node_modules" ]; then
    echo "[ERROR] node_modules not found. Run 'bash scripts/mobile.sh start' first."
    exit 1
fi

LOG_FILE="$LOG_DIR/mobile-type-check.log"
RELEASE_LOG_FILE="$LOG_DIR/mobile-release-readiness.log"

if [ ! -x "$TYPE_CHECK_BIN" ]; then
    echo "[ERROR] Missing vue-tsc executable: $TYPE_CHECK_BIN"
    exit 1
fi

if [ -f "$RELEASE_CHECK_BIN" ] && [ -f "$MANIFEST_FILE" ] && [ -f "$PAGES_FILE" ] && [ -f "$PACKAGE_FILE" ]; then
    echo "[INFO] Running mobile release readiness snapshot..." | tee "$RELEASE_LOG_FILE"
    if ! ballshow_run_node_script "$MOBILE_DIR" "$RELEASE_CHECK_BIN" "$MANIFEST_FILE" "$PAGES_FILE" "$PACKAGE_FILE" "$PRODUCTION_ENV_FILE" 2>&1 | tee -a "$RELEASE_LOG_FILE"; then
        echo "[WARN] Mobile release blockers detected. See $RELEASE_LOG_FILE for details." | tee -a "$LOG_FILE"
    fi
fi

echo "[INFO] Running mobile type check..." | tee "$LOG_FILE"
ballshow_run_node_cli "$MOBILE_DIR" "node_modules/.bin/vue-tsc" --noEmit 2>&1 | tee -a "$LOG_FILE"
