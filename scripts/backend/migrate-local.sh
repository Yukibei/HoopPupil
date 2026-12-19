#!/bin/bash
# 本地库按生产同一份迁移目录与 schema_migrations 记录追平结构，避免代码已用新表而本地库缺表。

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
MIGRATIONS_DIR="$PROJECT_ROOT/deploy/hooppupil/migrations"
DB_HOST="${BALLSHOW_DB_HOST:-127.0.0.1}"
DB_PORT="${BALLSHOW_DB_PORT:-3306}"
DB_NAME="${BALLSHOW_DB_NAME:-ballshow}"
DB_USER="${BALLSHOW_DB_USER:-root}"
export MYSQL_PWD="${BALLSHOW_DB_PASSWORD:-root}"

if ! command -v mysql >/dev/null 2>&1; then
    echo "[ERROR] 未找到 mysql 客户端，无法执行本地迁移。"
    exit 1
fi

mysql_exec() {
    mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USER" --default-character-set=utf8mb4 "$@" "$DB_NAME"
}

mysql_exec <<'SQL'
CREATE TABLE IF NOT EXISTS schema_migrations (
  filename VARCHAR(255) PRIMARY KEY,
  applied_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='部署迁移记录';
SQL

APPLIED="$(mysql_exec -N -e "SELECT filename FROM schema_migrations")"

shopt -s nullglob
MIGRATION_FILES=("$MIGRATIONS_DIR"/*.sql)
mapfile -t MIGRATION_FILES < <(printf '%s\n' "${MIGRATION_FILES[@]}" | sort)

pending_count=0
for migration_file in "${MIGRATION_FILES[@]}"; do
    [ -n "$migration_file" ] || continue
    filename="$(basename "$migration_file")"
    if [[ ! "$filename" =~ ^[a-zA-Z0-9._-]+\.sql$ ]]; then
        echo "[ERROR] 迁移文件名非法: $filename"
        exit 1
    fi
    if grep -qx "$filename" <<<"$APPLIED"; then
        continue
    fi
    echo "[INFO] 应用本地迁移: $filename"
    mysql_exec < "$migration_file"
    mysql_exec -e "INSERT INTO schema_migrations (filename, applied_at) VALUES ('$filename', NOW())"
    pending_count=$((pending_count + 1))
done

echo "[OK] 本地数据库迁移完成（本次应用 $pending_count 个）。"
