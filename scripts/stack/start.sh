#!/bin/bash
# 首次启动 ReID 会安装 CUDA 版 PyTorch（数 GB），耗时取决于网速。

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SCRIPTS_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
export BALLSHOW_REID_PORT="${BALLSHOW_REID_PORT:-18000}"
export BALLSHOW_REID_SERVICE_URL="${BALLSHOW_REID_SERVICE_URL:-http://localhost:$BALLSHOW_REID_PORT}"

echo "[1/5] 启动 ReID 服务..."
bash "$SCRIPTS_ROOT/reid/start.sh"

echo "[2/5] 启动 Agent 服务..."
bash "$SCRIPTS_ROOT/agent.sh" start

echo "[3/5] 启动后端服务..."
bash "$SCRIPTS_ROOT/backend/start.sh"

echo "[4/5] 启动管理 Web..."
bash "$SCRIPTS_ROOT/frontend/start.sh"

echo "[5/5] 启动 H5..."
bash "$SCRIPTS_ROOT/mobile/start.sh"

bash "$SCRIPT_DIR/status.sh"
