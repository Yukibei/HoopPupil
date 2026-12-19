#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="${ROOT}/logs"
LOG_FILE="${LOG_DIR}/check_pose_stgcn_video_route.log"

mkdir -p "${LOG_DIR}"
cd "${ROOT}"

if [ -d "${ROOT}/.venv/Scripts" ]; then
  export PATH="${ROOT}/.venv/Scripts:${PATH}"
fi

UV_BIN="uv"
if command -v uv.exe >/dev/null 2>&1; then
  UV_BIN="uv.exe"
fi

echo "[test] run stgcn video route regression"
"${UV_BIN}" run python -m unittest discover -s tests -p "test_pose_stgcn_video_router.py" -v | tee "${LOG_FILE}"
echo "[test] run pose io utils regression"
"${UV_BIN}" run python -m unittest discover -s tests -p "test_pose_io_utils.py" -v | tee -a "${LOG_FILE}"
echo "[test] run joint context scoring regression"
"${UV_BIN}" run python -m unittest discover -s tests/pose_video -p "test_joint_context_scoring.py" -v | tee -a "${LOG_FILE}"
