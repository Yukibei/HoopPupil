#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="${ROOT}/logs"
LOG_FILE="${LOG_DIR}/check_pose_advanced_features_backend.log"

mkdir -p "${LOG_DIR}"
cd "${ROOT}"

if [ -d "${ROOT}/.venv/Scripts" ]; then
  export PATH="${ROOT}/.venv/Scripts:${PATH}"
fi

UV_BIN="uv"
if command -v uv.exe >/dev/null 2>&1; then
  UV_BIN="uv.exe"
fi

echo "[test] run pose advanced features backend tests"
"${UV_BIN}" run python -m unittest discover -s tests/pose_video -p "test_advanced_features.py" -v | tee "${LOG_FILE}"
"${UV_BIN}" run python -m unittest discover -s . -p "test_video_performance_paths.py" -v | tee -a "${LOG_FILE}"
"${UV_BIN}" run python -m unittest discover -s tests -p "test_reid_explain_compare_router.py" -v | tee -a "${LOG_FILE}"
