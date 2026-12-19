#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/test-auth-session.log"

mkdir -p "${LOG_DIR}"
cd "${ROOT_DIR}"

MVN_BIN="${MVN_BIN:-$(command -v mvn || true)}"
if [[ -z "${MVN_BIN}" ]]; then
  MVN_BIN="$(command -v mvn.cmd || true)"
fi

is_wsl() {
  grep -qi microsoft /proc/version 2>/dev/null
}

run_windows_maven_from_wsl() {
  local root_win
  local mvn_win
  root_win="$(wslpath -w "${ROOT_DIR}")"
  mvn_win="$(cmd.exe /c "where mvn.cmd" 2>/dev/null | tr -d '\r' | head -n 1)"

  if [[ -z "${mvn_win}" ]]; then
    echo "未找到 Windows mvn.cmd，无法执行后端认证会话测试。" >&2
    return 1
  fi

  powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "\
\$ErrorActionPreference = 'Stop'; \
\$jdk = 'C:\Program Files\Eclipse Adoptium\jdk-8.0.462.8-hotspot'; \
if (-not (Test-Path -LiteralPath \$jdk)) { \$jdk = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.10.7-hotspot' }; \
\$env:JAVA_HOME = \$jdk; \
Set-Location -LiteralPath '${root_win}'; \
& '${mvn_win}' '-pl' 'ballshow-admin' '-am' '-DskipTests' 'compile'; \
if (\$LASTEXITCODE -ne 0) { exit \$LASTEXITCODE }; \
& '${mvn_win}' '-pl' 'ballshow-framework' '-am' '-DfailIfNoTests=false' '-Dsurefire.failIfNoSpecifiedTests=false' '-Dtest=TokenServiceTest' 'test'; \
exit \$LASTEXITCODE"
}

if [[ -z "${MVN_BIN}" && ! is_wsl ]]; then
  echo "未找到 mvn，无法执行后端认证会话测试。" >&2
  exit 1
fi

{
  echo "[test-auth-session] $(date '+%Y-%m-%d %H:%M:%S') 开始执行 TokenServiceTest"
  if is_wsl; then
    run_windows_maven_from_wsl
  else
    "${MVN_BIN}" -pl ballshow-admin -am -DskipTests compile
    "${MVN_BIN}" -pl ballshow-framework -am -DfailIfNoTests=false -Dsurefire.failIfNoSpecifiedTests=false -Dtest=TokenServiceTest test
  fi
} 2>&1 | tee "${LOG_FILE}"
