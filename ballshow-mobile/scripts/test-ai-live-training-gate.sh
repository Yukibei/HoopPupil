#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")/.."

mkdir -p logs

GATE_LOG="logs/ai-live-training-gate.log"

{
  echo "[live-training-gate] $(date '+%Y-%m-%d %H:%M:%S') 开始执行互动训练发布门禁"
  bash scripts/test-ai-live-training.sh
  bash scripts/test-ai-live-training-app-bridge.sh
  bash scripts/test-ai-live-training-shell.sh
  bash scripts/type-check.sh
  echo "[live-training-gate] $(date '+%Y-%m-%d %H:%M:%S') 互动训练发布门禁通过"
} 2>&1 | tee "${GATE_LOG}"
