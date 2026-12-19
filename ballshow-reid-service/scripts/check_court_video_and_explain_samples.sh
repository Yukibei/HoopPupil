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

"$UV_BIN" run python -c "from pathlib import Path; files = sorted(Path('app/court').glob('*.py')) + [Path('scripts/generate_explain_samples.py')]; [compile(path.read_text(encoding='utf-8'), str(path), 'exec') for path in files]"
"$UV_BIN" run python -c "from app.court.video_analysis import analyze_video_to_court_assets; from app.court.router import router; print(analyze_video_to_court_assets.__name__, router.prefix)"
