#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")/.."

mkdir -p logs

resolve_windows_command() {
  local command_name="$1"
  local windows_path
  windows_path="$(cmd.exe /c "where ${command_name}" 2>/dev/null | tr -d '\r' | head -n 1)"

  if [[ -z "${windows_path}" ]]; then
    return 1
  fi

  printf '%s\n' "${windows_path}" | sed -E 's#^([A-Za-z]):#/mnt/\L\1#; s#\\#/#g'
}

NODE_BIN="$(command -v node || true)"
if [[ -z "${NODE_BIN}" ]]; then
  NODE_BIN="$(resolve_windows_command node.exe)"
fi

if [[ -z "${NODE_BIN}" ]]; then
  echo "未找到 node 运行时，无法执行互动训练壳测试。" >&2
  exit 1
fi

{
  echo "[live-training-shell] $(date '+%Y-%m-%d %H:%M:%S') 开始执行训练壳回归测试"
  "${NODE_BIN}" --experimental-strip-types tests/ai/live-training-shell-route.test.ts
  "${NODE_BIN}" --experimental-strip-types tests/ai/live-training-shell-ui.test.ts
  "${NODE_BIN}" --experimental-strip-types tests/ai/live-training-shell-overlay.test.ts
  "${NODE_BIN}" --experimental-strip-types tests/ai/live-training-shell-stage-fill.test.ts
  "${NODE_BIN}" tests/ai/live-training-shell-native-camera-import.test.mjs
  "${NODE_BIN}" tests/ai/uts-mediapipe-build-guard.test.mjs
} 2>&1 | tee logs/ai-live-training-shell.log
