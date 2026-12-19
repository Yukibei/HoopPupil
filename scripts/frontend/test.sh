#!/usr/bin/env bash
# ============================================================
# BallShow 前端测试脚本
# 输出: logs/frontend-test.log
# ============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
FRONTEND_DIR="$PROJECT_ROOT/ballshow-front/BallShow"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/frontend-test.log"

source "$PROJECT_ROOT/scripts/lib/node-cli.sh"

mkdir -p "$LOG_DIR"
cd "$FRONTEND_DIR"

ballshow_require_node

echo "[INFO] 开始执行前端测试..." | tee "$LOG_FILE"

TEST_ARGS=("$@")
if [ ${#TEST_ARGS[@]} -eq 0 ]; then
    TEST_ARGS=()
    for file in tests/*.test.mjs tests/*.test.js; do
        TEST_ARGS+=("$file")
    done
fi

if ballshow_is_wsl; then
    FRONTEND_DIR_WIN="$(wslpath -w "$FRONTEND_DIR")"
    TEST_ARGS_WIN=()
    for file in "${TEST_ARGS[@]}"; do
        TEST_ARGS_WIN+=("${file//\//\\}")
    done
    cmd.exe /c "cd /d $FRONTEND_DIR_WIN && node --test ${TEST_ARGS_WIN[*]}" 2>&1 | tee -a "$LOG_FILE"
else
    node --test "${TEST_ARGS[@]}" 2>&1 | tee -a "$LOG_FILE"
fi
