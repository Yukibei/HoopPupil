#!/bin/bash
# ============================================================
# BallShow mobile OpenCLAW floating Lobster tests
# Output: logs/mobile-test-ai-floating-lobster.log
# ============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
MOBILE_DIR="$PROJECT_ROOT/ballshow-mobile"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/mobile-test-ai-floating-lobster.log"
TEST_DIR="$MOBILE_DIR/tests/floating"
TMP_DIR="$MOBILE_DIR/.tmp/ai-floating-lobster-test"
TMP_DIR_REL=".tmp/ai-floating-lobster-test"

. "$PROJECT_ROOT/scripts/lib/node-cli.sh"

mkdir -p "$LOG_DIR"
cd "$MOBILE_DIR"

ballshow_require_node

if [ ! -d "node_modules" ]; then
    echo "[ERROR] node_modules not found. Run 'bash scripts/mobile.sh start' first." | tee "$LOG_FILE"
    exit 1
fi

mapfile -t TEST_FILES < <(find "$TEST_DIR" -maxdepth 1 -name "lobster*.test.ts" | sort)
if [ "${#TEST_FILES[@]}" -eq 0 ]; then
    echo "[ERROR] No Lobster floating tests found in $TEST_DIR." | tee "$LOG_FILE"
    exit 1
fi

TEST_FILE_RELS=()
for test_file in "${TEST_FILES[@]}"; do
    TEST_FILE_RELS+=("${test_file#$MOBILE_DIR/}")
done

echo "[INFO] Running mobile OpenCLAW floating tests..." | tee "$LOG_FILE"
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
    "${TEST_FILE_RELS[@]}" 2>&1 | tee -a "$LOG_FILE"

for test_file in "${TEST_FILE_RELS[@]}"; do
    compiled_file="$TMP_DIR/${test_file%.ts}.js"
    ballshow_run_node_script "$MOBILE_DIR" "$compiled_file" 2>&1 | tee -a "$LOG_FILE"
done
