#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

cd "${PROJECT_ROOT}"

if command -v powershell.exe >/dev/null 2>&1; then
  PROJECT_ROOT_WIN="$(wslpath -w "${PROJECT_ROOT}")"
  powershell.exe -NoProfile -Command "Set-Location '${PROJECT_ROOT_WIN}'; & mvn.cmd -pl ballshow-admin,ballshow-basketball -am '-Dtest=BballChatMessageServiceImplTest,BballChatControllerTest,ChatWebSocketControllerTest' '-Dsurefire.failIfNoSpecifiedTests=false' test"
else
  mvn -pl ballshow-admin,ballshow-basketball -am -Dtest=BballChatMessageServiceImplTest,BballChatControllerTest,ChatWebSocketControllerTest -Dsurefire.failIfNoSpecifiedTests=false test
fi
