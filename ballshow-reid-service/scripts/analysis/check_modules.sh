#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
source "$SCRIPT_DIR/common.sh"
cd "$PROJECT_ROOT"

export PYTHONDONTWRITEBYTECODE=1

TMP_PY="$PROJECT_ROOT/.tmp_analysis_module_check.py"
cleanup() {
    rm -f "$TMP_PY"
}
trap cleanup EXIT

cat >"$TMP_PY" <<'PY'
import ast
from pathlib import Path

required_files = [
    Path("app/demo/analysis/__init__.py"),
    Path("app/demo/analysis/renderer.py"),
    Path("app/demo/analysis/cli.py"),
]

for path in required_files:
    if not path.exists():
        raise FileNotFoundError(f"Missing required file: {path}")
    ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    print(f"OK AST: {path}")
PY

echo "=== Analysis Module Check ==="
analysis_run_python "$PROJECT_ROOT" "$(basename "$TMP_PY")"
analysis_run_python "$PROJECT_ROOT" -m app.demo.analysis.cli --help > /dev/null
echo "OK CLI help"
bash "$SCRIPT_DIR/run_demo.sh" --help > /dev/null
echo "OK wrapper help"
