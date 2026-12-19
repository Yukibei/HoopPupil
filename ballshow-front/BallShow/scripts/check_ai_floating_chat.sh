#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT_WIN="$(wslpath -w "$PROJECT_ROOT")"

cd "$PROJECT_ROOT"

check_file() {
  local relative_path="$1"
  if [[ ! -f "$PROJECT_ROOT/$relative_path" ]]; then
    echo "[check] missing file: $relative_path" >&2
    exit 1
  fi
}

echo "[check] verify AI assistant frontend files"
check_file "src/components/ai-agent/cursor/AgentCursor.vue"
check_file "src/components/ai-agent/cursor/useAgentCursor.js"
check_file "src/components/ai-agent/narration/agentNarrationTemplates.js"
check_file "src/components/ai-agent/narration/generateActionNarration.js"
check_file "src/components/ai-agent/narration/resultInterpreter.js"
check_file "src/components/ai-agent/support/presetResultLoader.js"
check_file "src/components/ai-chat/panel/AiFollowUpPrompts.vue"
check_file "src/components/ai-chat/panel/AiMessageMarkdown.vue"
check_file "src/components/ai-chat/support/markdownSupport.js"
check_file "public/demo-agent/manifests/preset-reid-result.json"
check_file "public/demo-agent/manifests/preset-pose-result.json"
check_file "public/demo-agent/manifests/preset-report-result.json"
check_file "public/demo-agent/pose/videos/demo-pose-video.mp4"

echo "[test] run AI assistant frontend tests"
powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; node --test tests/aiAssistantSupport.test.js tests/aiChatSessionState.test.js tests/assistantStreamRequest.test.js tests/createAiStream.test.js tests/createFloatingAiChat.test.js tests/starterPrompts.test.js tests/aiAgentExecutor.test.js tests/agentVisualFocus.test.js tests/agentActionBus.test.js tests/agentPageContexts.test.js tests/guidePageContexts.test.js tests/demoAssetLoader.test.js tests/agentCursor.test.js tests/agentNarration.test.js tests/resultInterpreter.test.js tests/markdownSupport.test.js tests/aiAssistantPage.test.js tests/userAttachmentSupport.test.js tests/agentPlanner.test.js"
echo "[build] run frontend production build"
powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; npm run build:prod"
