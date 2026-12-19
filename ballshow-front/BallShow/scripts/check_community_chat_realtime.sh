#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT_WIN="$(wslpath -w "$PROJECT_ROOT")"

cd "$PROJECT_ROOT"

powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; node --test tests/communityChatContactsSupport.test.js tests/communityChatText.test.js tests/communityChatUnreadSync.test.js tests/chatCallCenterSource.test.js tests/chatCallCenterSupport.test.js tests/navbarChatSupport.test.js tests/websocketSupport.test.js tests/webrtc.test.js"
powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; npm run build:prod"
