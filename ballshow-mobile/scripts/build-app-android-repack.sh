#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PS_SCRIPT="${ROOT_DIR}/scripts/build-app-android-repack.ps1"

bash "${ROOT_DIR}/scripts/sync-uni-config.sh"

if command -v wslpath >/dev/null 2>&1; then
  PS_SCRIPT="$(wslpath -w "${PS_SCRIPT}")"
fi

powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass \
  -File "${PS_SCRIPT}" "$@"
