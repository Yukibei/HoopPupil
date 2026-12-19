#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
ROOT_DIR_WIN="$(wslpath -w "$ROOT_DIR")"
PREPARE_SQL="${ROOT_DIR}/sql/basketball-domain/hardening/2026-03-29-basketball-schema-prepare.sql"
HARDEN_SQL="${ROOT_DIR}/sql/basketball-domain/hardening/2026-03-29-basketball-schema-hardening.sql"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/harden-basketball-schema.log"
LOG_FILE_WIN="$(wslpath -w "$LOG_FILE")"

DB_HOST="${BALLSHOW_DB_HOST:-localhost}"
DB_PORT="${BALLSHOW_DB_PORT:-3306}"
DB_NAME="${BALLSHOW_DB_NAME:-ballshow}"
DB_USER="${BALLSHOW_DB_USER:-root}"
DB_PASS="${BALLSHOW_DB_PASS:-root}"

mkdir -p "${LOG_DIR}"
: > "${LOG_FILE}"
cd "${ROOT_DIR}"

run_sql_file() {
  local sql_file="$1"
  local sql_file_win
  sql_file_win="$(wslpath -w "$sql_file")"

  powershell.exe -NoProfile -Command "\
    Set-Location '$ROOT_DIR_WIN'; \
    \$mysql = Get-Command mysql -ErrorAction SilentlyContinue; \
    if (-not \$mysql) { Write-Error 'mysql command not found in PATH'; exit 1 }; \
    \$env:MYSQL_PWD = '$DB_PASS'; \
    \$command = '\"' + \$mysql.Source + '\" --host=${DB_HOST} --port=${DB_PORT} --user=${DB_USER} --database=${DB_NAME} --default-character-set=utf8mb4 < \"${sql_file_win}\" >> \"${LOG_FILE_WIN}\" 2>&1'; \
    cmd.exe /c \$command; \
    if (\$LASTEXITCODE -ne 0) { Get-Content '${LOG_FILE_WIN}'; exit \$LASTEXITCODE }"
}

echo "[db] prepare basketball schema hardening" | tee -a "${LOG_FILE}"
run_sql_file "${PREPARE_SQL}"

echo "[db] apply basketball schema hardening" | tee -a "${LOG_FILE}"
run_sql_file "${HARDEN_SQL}"

echo "[db] basketball schema hardened, log: ${LOG_FILE}"
