#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="${ROOT}/logs"
LOG_FILE="${LOG_DIR}/check_reid_explain_compat.log"
LIB_SCRIPT="${ROOT}/../scripts/lib/reid-uv.sh"

mkdir -p "${LOG_DIR}"
cd "${ROOT}"

source "${LIB_SCRIPT}"

echo "[check] run reid explain compatibility guard (m2 base+oaa+oaa_jersey+final_motion)"
ballshow_ensure_reid_requirements "${ROOT}" "fastapi"
ballshow_run_reid_script "${ROOT}" "scripts/check_reid_explain_compat.py" | tee "${LOG_FILE}"
