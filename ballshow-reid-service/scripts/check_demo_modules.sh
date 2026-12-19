#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

if [[ -n "${PYTHON:-}" ]]; then
  PYTHON_BIN="$PYTHON"
elif [[ -x "$REPO_ROOT/.venv/Scripts/python.exe" ]]; then
  PYTHON_BIN="$REPO_ROOT/.venv/Scripts/python.exe"
elif [[ -x "$REPO_ROOT/.venv/bin/python" ]]; then
  PYTHON_BIN="$REPO_ROOT/.venv/bin/python"
else
  PYTHON_BIN="python"
fi

export PYTHONDONTWRITEBYTECODE=1

echo "=== Demo Module Check ==="
echo "PYTHON=$PYTHON_BIN"

echo "[1/4] AST parse"
"$PYTHON_BIN" - <<'PY'
import ast
from pathlib import Path
files = [
    Path('app/demo/pipeline.py'),
    Path('app/demo/review.py'),
    Path('app/demo/pipeline_args.py'),
    Path('app/demo/filters/demo_filter.py'),
    Path('app/demo/filters/play_area.py'),
    Path('app/demo/highlight/result.py'),
    Path('app/demo/highlight/service.py'),
    Path('app/demo/highlight/cli.py'),
]
for path in files:
    ast.parse(path.read_text(encoding='utf-8'), filename=str(path))
    print(f'OK AST: {path}')
PY

echo "[2/4] CLI help"
"$PYTHON_BIN" -m app.demo.pipeline --help > /dev/null
"$PYTHON_BIN" -m app.demo.review --help > /dev/null
"$PYTHON_BIN" -m app.demo.highlight.cli --help > /dev/null
echo "OK CLI help"

echo "[3/4] app/demo root file count"
find app/demo -maxdepth 1 -type f | wc -l

echo "[4/4] line counts"
"$PYTHON_BIN" - <<'PY'
from pathlib import Path
for path in [Path('app/demo/pipeline.py'), Path('app/demo/review.py')]:
    count = len(path.read_text(encoding='utf-8').splitlines())
    print(f'{path}: {count}')
PY
