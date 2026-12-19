#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/test-pose-poster-resolver.log"

mkdir -p "${LOG_DIR}"
cd "${ROOT_DIR}"

echo "[test] run PosePosterManifestResolverTest"
mvn -pl ballshow-basketball -am -Dtest=PosePosterManifestResolverTest -Dsurefire.failIfNoSpecifiedTests=false test | tee "${LOG_FILE}"
