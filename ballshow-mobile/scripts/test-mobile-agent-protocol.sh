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
  echo "未找到 node 运行时，无法执行 OpenCLAW 协议测试。" >&2
  exit 1
fi

TS_LOADER_IMPORT='data:text/javascript,import { register } from "node:module"; import { pathToFileURL } from "node:url"; register("./scripts/ts-extension-loader.mjs", pathToFileURL("./"));'

"${NODE_BIN}" \
  --experimental-strip-types \
  --import "${TS_LOADER_IMPORT}" \
  tests/ai/mobile-agent-protocol.test.ts | tee logs/mobile-agent-protocol.log
