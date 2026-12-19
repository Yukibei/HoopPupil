#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/refresh-basketball-domain-data.log"

mkdir -p "${LOG_DIR}"

{
  echo "[refresh] start basketball domain refresh"
  bash "${SCRIPT_DIR}/seed-pk-rich-data.sh"
  bash "${SCRIPT_DIR}/repair-basketball-data.sh"
  bash "${SCRIPT_DIR}/normalize-basketball-domain-data.sh"
  bash "${SCRIPT_DIR}/repair-basketball-data.sh"
  echo "[refresh] basketball domain refresh completed"
} | tee "${LOG_FILE}"
