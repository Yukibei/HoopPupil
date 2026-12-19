#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT_WIN="$(wslpath -w "$PROJECT_ROOT")"

cd "$PROJECT_ROOT"

bash "$SCRIPT_DIR/capture_ai_report_layout.sh"
powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; npm run build:prod"
