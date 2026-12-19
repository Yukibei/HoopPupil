#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SCRIPTS_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "[1/5] 停止 H5..."
bash "$SCRIPTS_ROOT/mobile/stop.sh"

echo "[2/5] 停止管理 Web..."
bash "$SCRIPTS_ROOT/frontend/stop.sh"

echo "[3/5] 停止后端服务..."
bash "$SCRIPTS_ROOT/backend/stop.sh"

echo "[4/5] 停止 Agent 服务..."
bash "$SCRIPTS_ROOT/agent.sh" stop

echo "[5/5] 停止 ReID 服务..."
bash "$SCRIPTS_ROOT/reid/stop.sh"
