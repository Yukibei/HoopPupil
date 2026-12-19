#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT_WIN="$(wslpath -w "$PROJECT_ROOT")"

cd "$PROJECT_ROOT"

powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; node --test tests/trainingDribbleTargets.test.js tests/trainingDribbleBadgePlacement.test.js tests/trainingShootingRuntime.test.js"
powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; node --input-type=module -e \"import('./src/views/ai-pose/training/trainingShootingRuntime.js').then(() => import('./src/views/ai-pose/training/trainingShootingGeometry.js')).then(() => import('./src/views/ai-pose/training/useMatchedPanelHeight.js')).then(() => console.log('training modules ok'))\""
powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; node --input-type=module -e \"import fs from 'node:fs'; import { parse } from '@vue/compiler-sfc'; const files=['src/views/ai-pose/training/index.vue','src/views/ai-pose/components/training/TrainingPanel.vue','src/views/ai-pose/components/training/TrainingCanvas.vue']; for (const file of files) { const source = fs.readFileSync(file, 'utf8'); const { errors } = parse(source, { filename: file }); if (errors.length) { console.error(file, errors); process.exit(1); } } console.log('training vue parse ok');\""
