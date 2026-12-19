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

"$UV_BIN" run python -m unittest discover -s tests -p "test_court_calibrator_behaviors.py" -v
"$UV_BIN" run python -m unittest discover -s tests -p "test_court_calibrator_keypoint_resolution.py" -v
"$UV_BIN" run python -m unittest discover -s tests -p "test_court_calibration_selection.py" -v