#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
BASE_URL="${1:-http://127.0.0.1:5174}"

cd "$PROJECT_ROOT"
mkdir -p logs/mobile-release

if command -v uv >/dev/null 2>&1; then
    uv run --with playwright -- python "$SCRIPT_DIR/check_local_release.py" "$BASE_URL"
elif command -v uv.exe >/dev/null 2>&1 && command -v wslpath >/dev/null 2>&1; then
    uv.exe run --with playwright -- python "$(wslpath -w "$SCRIPT_DIR/check_local_release.py")" "$BASE_URL"
else
    echo "[ERROR] 缺少 uv，无法执行移动端浏览器验收。" >&2
    exit 1
fi
