#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

PORT="${1:-8000}"
to_native_path() {
  local input="$1"
  if command -v cygpath >/dev/null 2>&1; then
    cygpath -w "$input"
    return
  fi
  if command -v wslpath >/dev/null 2>&1; then
    wslpath -w "$input"
    return
  fi
  printf '%s' "$input"
}

SCRIPT_PATH="$(to_native_path "$ROOT/scripts/stop_reid_service.ps1")"
powershell.exe -NoProfile -File "$SCRIPT_PATH" -Port "$PORT"
