#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT_WIN="$(wslpath -w "$PROJECT_ROOT")"

cd "$PROJECT_ROOT"

powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; node --input-type=module -e \"import('./src/views/ai-pose/training/achievements/achievementCatalog.js').then(() => import('./src/views/ai-pose/training/progress/progressView.js')).then(() => import('./src/views/ai-pose/training/trainingPlanView.js')).then(() => console.log('training helper modules ok'))\""

powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; node --input-type=module -e \"import fs from 'node:fs'; import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); const files=['src/views/ai-pose/training/achievements/index.vue','src/views/ai-pose/training/progress/index.vue','src/views/ai-pose/training/plans/index.vue','src/views/ai-pose/training/plans/detail.vue','src/views/ai-pose/training/components/DailyGoalWidget.vue','src/views/ai-pose/training/index.vue','src/views/ai-pose/components/training/TrainingPanel.vue','src/views/ai-pose/components/training/TrainingCanvas.vue']; const compilerPkgPath='@vue/compiler-sfc'; try { const { parse } = require(compilerPkgPath); for (const file of files) { const source = fs.readFileSync(file, 'utf8'); const { errors } = parse(source, { filename: file }); if (errors.length) { console.error(file, errors); process.exit(1); } } console.log('training pages vue parse ok'); } catch (error) { console.warn('compiler-sfc missing, fallback to vite build check:', error?.code || error?.message || error); }\""

powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; npm run build:prod -- --emptyOutDir false"
