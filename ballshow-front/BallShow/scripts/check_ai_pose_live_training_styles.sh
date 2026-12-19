#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT_WIN="$(wslpath -w "$PROJECT_ROOT")"

cd "$PROJECT_ROOT"

powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; node --test tests/trainingCanvasHud.test.js tests/trainingLiveTrainingModes.test.js tests/trainingLiveVisualConfig.test.js tests/trainingCanvasModesSurface.test.js tests/trainingShootingRuntime.test.js tests/trainingDribbleBadgePlacement.test.js"
