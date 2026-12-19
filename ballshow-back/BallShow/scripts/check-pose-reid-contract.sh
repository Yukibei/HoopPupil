#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/check-pose-reid-contract.log"

mkdir -p "${LOG_DIR}"
cd "${ROOT_DIR}"

echo "[test] run pose/reid backend contract tests"
if command -v powershell.exe >/dev/null 2>&1; then
  ROOT_DIR_WIN="$(wslpath -w "${ROOT_DIR}")"
  LOG_FILE_WIN="$(wslpath -w "${LOG_FILE}")"
  powershell.exe -NoProfile -Command "\
    Set-Location '${ROOT_DIR_WIN}'; \
    \$env:JAVA_HOME='C:\\Program Files\\Eclipse Adoptium\\jdk-8.0.462.8-hotspot'; \
    \$env:Path=\"\$env:JAVA_HOME\\bin;\$env:Path\"; \
    mvn --% -pl ballshow-admin,ballshow-basketball -am -Dtest=PoseApiResponseParserTest,PoseApiClientConfigurationTest,PoseApiClientVideoResponseTest,PoseStgcnApiClientTest,PoseControllerTest,ReidApiClientTest,ReidControllerTest -Dsurefire.failIfNoSpecifiedTests=false test 2>&1 | Tee-Object -FilePath '${LOG_FILE_WIN}'"
else
  mvn -pl ballshow-admin,ballshow-basketball -am -Dtest=PoseApiResponseParserTest,PoseApiClientConfigurationTest,PoseApiClientVideoResponseTest,PoseStgcnApiClientTest,PoseControllerTest,ReidApiClientTest,ReidControllerTest -Dsurefire.failIfNoSpecifiedTests=false test | tee "${LOG_FILE}"
fi
