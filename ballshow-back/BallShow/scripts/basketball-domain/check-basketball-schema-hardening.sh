#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
ROOT_DIR_WIN="$(wslpath -w "$ROOT_DIR")"
SQL_FILE="${ROOT_DIR}/sql/basketball-domain/check/2026-03-29-basketball-schema-hardening-check.sql"
SQL_FILE_WIN="$(wslpath -w "$SQL_FILE")"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/check-basketball-schema-hardening.log"
LOG_FILE_WIN="$(wslpath -w "$LOG_FILE")"

DB_HOST="${BALLSHOW_DB_HOST:-localhost}"
DB_PORT="${BALLSHOW_DB_PORT:-3306}"
DB_NAME="${BALLSHOW_DB_NAME:-ballshow}"
DB_USER="${BALLSHOW_DB_USER:-root}"
DB_PASS="${BALLSHOW_DB_PASS:-root}"

mkdir -p "${LOG_DIR}"
cd "${ROOT_DIR}"

echo "[db] check basketball schema hardening"
powershell.exe -NoProfile -Command "\
  Set-Location '$ROOT_DIR_WIN'; \
  \$mysql = Get-Command mysql -ErrorAction SilentlyContinue; \
  if (-not \$mysql) { Write-Error 'mysql command not found in PATH'; exit 1 }; \
  \$env:MYSQL_PWD = '$DB_PASS'; \
  \$command = '\"' + \$mysql.Source + '\" --host=${DB_HOST} --port=${DB_PORT} --user=${DB_USER} --database=${DB_NAME} --default-character-set=utf8mb4 < \"${SQL_FILE_WIN}\" > \"${LOG_FILE_WIN}\" 2>&1'; \
  cmd.exe /c \$command; \
  if (\$LASTEXITCODE -ne 0) { Get-Content '${LOG_FILE_WIN}'; exit \$LASTEXITCODE }"

echo "[db] basketball schema hardening checked, log: ${LOG_FILE}"
