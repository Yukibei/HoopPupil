#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT_WIN="$(wslpath -w "$PROJECT_ROOT")"
LOG_DIR="$PROJECT_ROOT/logs"

mkdir -p "$LOG_DIR"

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
LOG_FILE_WIN="$(wslpath -w "$LOG_DIR/ai_assistant_page_check_${TIMESTAMP}.log")"

cd "$PROJECT_ROOT"

powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; node --test tests/aiAssistantPage.test.js tests/aiAssistantSupport.test.js tests/assistantStreamRequest.test.js tests/createFloatingAiChatSessionSync.test.js tests/voiceRecognitionSupport.test.js 2>&1 | Tee-Object -FilePath '$LOG_FILE_WIN'"
