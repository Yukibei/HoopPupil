#!/usr/bin/env bash
# ============================================================
# BallShow 前端生产构建脚本
# 输出: logs/frontend-build.log
# ============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
FRONTEND_DIR="$PROJECT_ROOT/ballshow-front/BallShow"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/frontend-build.log"
source "$PROJECT_ROOT/scripts/lib/node-cli.sh"

mkdir -p "$LOG_DIR"
cd "$FRONTEND_DIR"

ballshow_require_node

if [ ! -d "node_modules" ]; then
    echo "[ERROR] 未找到 node_modules，请先执行依赖安装。"
    exit 1
fi

echo "[INFO] 开始执行前端生产构建..." | tee "$LOG_FILE"
ballshow_run_node_cli "$FRONTEND_DIR" "node_modules/.bin/vite" build 2>&1 | tee -a "$LOG_FILE"