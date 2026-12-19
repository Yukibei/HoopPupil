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

echo "[check] verify AI center overview files"
check_file "src/views/ai-center/overview/components/OverviewShowcaseCard.vue"
check_file "src/views/ai-center/overview/overviewContent.ts"

echo "[test] verify journey card header alignment rule"
powershell.exe -NoProfile -Command "\
Set-Location '$PROJECT_ROOT_WIN'; \
\$content = Get-Content 'src/views/ai-center/overview/components/OverviewShowcaseCard.vue' -Raw -Encoding UTF8; \
if (\$content -notmatch '--journey-meta-offset: 10px;') { throw 'missing desktop journey offset' }; \
if (\$content -notmatch '--journey-marker-left: 20px;') { throw 'missing journey marker offset' }; \
if (\$content -notmatch 'padding-left: var\\(--journey-meta-offset\\);') { throw 'missing journey meta padding rule' }; \
if (\$content -notmatch 'left: var\\(--journey-marker-left\\);') { throw 'missing journey marker left rule' }; \
if (\$content -notmatch '--journey-meta-offset: 6px;') { throw 'missing mobile journey offset' }; \
Write-Output 'ai center overview layout ok'"
