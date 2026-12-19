#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
ROOT_DIR_WIN="$(wslpath -w "$ROOT_DIR")"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/check-ai-assistant-chat.log"
LOG_FILE_WIN="$(wslpath -w "$LOG_FILE")"

mkdir -p "${LOG_DIR}"
cd "${ROOT_DIR}"

check_file() {
  local relative_path="$1"
  if [[ ! -f "${ROOT_DIR}/${relative_path}" ]]; then
    echo "[check] missing file: ${relative_path}" >&2
    exit 1
  fi
}

check_test() {
  local test_name="$1"
  if [[ ",${TEST_CLASSES}," != *",${test_name},"* ]]; then
    echo "[check] missing test in TEST_CLASSES: ${test_name}" >&2
    exit 1
  fi
}

TEST_CLASSES="BballAssistantControllerTest,BballAssistantControllerSessionTest,BballAiAssistantServiceImplTest,BballAiAssistantServiceAgentContextPromptTest,BballAiAssistantSessionServiceTest,AiAssistantSchemaSupportTest,AiAssistantSchemaInitializerTest,RestrictedDemoScenarioPlannerTest,RestrictedAgentContextPlannerTest,RestrictedGuideScenarioPlannerTest,BallShowProjectKnowledgeTest"

echo "[check] verify AI assistant backend files"
check_file "ballshow-basketball/src/main/java/hoop/ballshow/ai/assistant/support/BallShowProjectKnowledge.java"
check_file "ballshow-basketball/src/test/java/hoop/ballshow/ai/assistant/support/BallShowProjectKnowledgeTest.java"
check_test "BallShowProjectKnowledgeTest"

echo "[test] run AI assistant backend tests"
powershell.exe -NoProfile -Command "\
  Set-Location '$ROOT_DIR_WIN'; \
  \$env:JAVA_HOME='C:\\Program Files\\Eclipse Adoptium\\jdk-8.0.462.8-hotspot'; \
  \$env:Path=\"\$env:JAVA_HOME\\bin;\$env:Path\"; \
  mvn --% -pl ballshow-admin,ballshow-basketball -am -Dtest=${TEST_CLASSES} -Dsurefire.failIfNoSpecifiedTests=false test 2>&1 | Tee-Object -FilePath '$LOG_FILE_WIN'"
