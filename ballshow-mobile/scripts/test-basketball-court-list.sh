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
  echo "node runtime not found, cannot run basketball court list tests." >&2
  exit 1
fi

"${NODE_BIN}" --experimental-strip-types tests/basketball/court-directory.test.ts | tee logs/basketball-court-directory.log
"${NODE_BIN}" --experimental-strip-types tests/basketball/court-list-page.test.ts | tee logs/basketball-court-list-page.log
