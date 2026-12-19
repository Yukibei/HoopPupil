#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="${ROOT}/logs"
LOG_FILE="${LOG_DIR}/check_pose_advanced_features_acceptance.log"

mkdir -p "${LOG_DIR}"
cd "${ROOT}"

if [ -d "${ROOT}/.venv/Scripts" ]; then
  export PATH="${ROOT}/.venv/Scripts:${PATH}"
fi

UV_BIN="uv"
if command -v uv.exe >/dev/null 2>&1; then
  UV_BIN="uv.exe"
fi

echo "[check] run pose advanced features acceptance"
"${UV_BIN}" run python scripts/check_pose_advanced_features_acceptance.py | tee "${LOG_FILE}"
