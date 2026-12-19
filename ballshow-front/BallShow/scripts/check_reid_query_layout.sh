#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT_WIN="$(wslpath -w "$PROJECT_ROOT")"

cd "$PROJECT_ROOT"

powershell.exe -NoProfile -Command "Set-Location '$PROJECT_ROOT_WIN'; node --input-type=module -e \"import fs from 'node:fs'; import { parse } from '@vue/compiler-sfc'; const files=['src/views/reid/query.vue','src/views/reid/components/ReidInlineHeatmap.vue']; for (const file of files) { const source = fs.readFileSync(file, 'utf8'); const { errors } = parse(source, { filename: file }); if (errors.length) { console.error(file, errors); process.exit(1); } } const query = fs.readFileSync('src/views/reid/query.vue', 'utf8'); const heatmap = fs.readFileSync('src/views/reid/components/ReidInlineHeatmap.vue', 'utf8'); if (!query.includes('inline-actions')) { throw new Error('query inline heatmap layout missing'); } if (!heatmap.includes('reid-press-buttons.css')) { throw new Error('heatmap press button style import missing'); } console.log('reid query layout ok');\""
