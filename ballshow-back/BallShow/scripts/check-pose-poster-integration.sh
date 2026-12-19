#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/check-pose-poster-integration.log"

mkdir -p "${LOG_DIR}"
cd "${ROOT_DIR}"

echo "[check] compile ballshow-admin with pose poster fallback integration"
mvn -pl ballshow-admin -am -DskipTests compile | tee "${LOG_FILE}"
