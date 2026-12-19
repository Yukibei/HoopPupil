#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT_WIN="$(wslpath -w "$PROJECT_ROOT")"

cd "$PROJECT_ROOT"

check_file() {
  local relative_path="$1"
  if [[ ! -f "$PROJECT_ROOT/$relative_path" ]]; then
    echo "[check] missing file: $relative_path" >&2
    exit 1
  fi
}

echo "[check] verify AI assistant post share files"
check_file "src/components/ai-agent/planner/agentPlanner.js"
check_file "src/components/ai-agent/planner/shareIntentSupport.js"
check_file "tests/agentPlanner.test.js"

echo "[test] run AI assistant post share regression test"
powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; node --test tests/agentPlanner.test.js"

echo "[check] ai assistant post share regression ok"
