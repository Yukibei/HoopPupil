#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ -d "$ROOT/.venv/Scripts" ]; then
  export PATH="$ROOT/.venv/Scripts:$PATH"
fi

UV_BIN="uv"
if command -v uv.exe >/dev/null 2>&1; then
  UV_BIN="uv.exe"
fi

"$UV_BIN" run python -c "from pathlib import Path; files = sorted(Path('app/explainability').glob('*.py')) + [Path('app/routers/explain_router.py'), Path('app/main.py')]; [compile(path.read_text(encoding='utf-8'), str(path), 'exec') for path in files]"
"$UV_BIN" run python -m unittest discover -s tests -p "test_reid_explain_compare_router.py" -v
"$UV_BIN" run python -c "print('/reid explainability sources compiled')"

