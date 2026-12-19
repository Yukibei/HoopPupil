#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
TASK_ID="${1:-}"
OUTPUT_PATH="${2:-$PROJECT_ROOT/logs/backend-pose-task.json}"
STATUS_ENDPOINT_BASE="${BALLSHOW_BACKEND_POSE_TASK_ENDPOINT:-http://127.0.0.1:8080/pose/task}"
MAX_POLL_SECONDS="${BALLSHOW_BACKEND_POSE_MAX_POLL_SECONDS:-300}"
POLL_INTERVAL_SECONDS="${BALLSHOW_BACKEND_POSE_POLL_INTERVAL_SECONDS:-3}"
LOGIN_ENDPOINT="${BALLSHOW_BACKEND_LOGIN_ENDPOINT:-http://127.0.0.1:8080/login}"
USERNAME="${BALLSHOW_BACKEND_USERNAME:-admin}"
PASSWORD="${BALLSHOW_BACKEND_PASSWORD:-admin123}"
TOKEN="${BALLSHOW_BACKEND_TOKEN:-}"

to_windows_path() {
    if command -v wslpath >/dev/null 2>&1; then
        wslpath -w "$1"
        return
    fi
    if command -v cygpath >/dev/null 2>&1; then
        cygpath -w "$1"
        return
    fi
    printf '%s\n' "$1"
}

extract_token() {
    tr -d '\r\n ' | sed -n 's/.*"token":"\([^"]*\)".*/\1/p'
}

login_and_get_token() {
    local payload
    local response
    payload=$(printf '{"username":"%s","password":"%s","code":"","uuid":""}' "$USERNAME" "$PASSWORD")

    if command -v curl.exe >/dev/null 2>&1; then
        response="$(curl.exe -sS -f \
            -H "Content-Type: application/json" \
            -d "$payload" \
            "$LOGIN_ENDPOINT")"
    else
        response="$(curl --silent --show-error --fail \
            -H "Content-Type: application/json" \
            -d "$payload" \
            "$LOGIN_ENDPOINT")"
    fi

    printf '%s' "$response" | extract_token
}

json_field() {
    local json_path="$1"
    local expr="$2"
    local windows_json_path
    windows_json_path="$(to_windows_path "$json_path")"

    JSON_PATH="$windows_json_path" JSON_EXPR="$expr" powershell.exe -NoProfile -Command "
        \$json = Get-Content -LiteralPath \$env:JSON_PATH -Raw | ConvertFrom-Json
        \$value = \$json
        foreach (\$part in \$env:JSON_EXPR.Split('.')) {
            if ([string]::IsNullOrWhiteSpace(\$part)) { continue }
            if (\$null -eq \$value) { break }
            \$value = \$value.\$part
        }
        if (\$null -eq \$value) { exit 0 }
        if (\$value -is [System.Array] -or \$value -is [PSCustomObject]) {
            \$value | ConvertTo-Json -Compress -Depth 20
        } else {
            Write-Output \$value
        }
    " | tr -d '\r'
}

if [ -z "$TASK_ID" ]; then
    echo "[ERROR] Usage: $0 <task-id> [output-path]" >&2
    exit 1
fi

mkdir -p "$(dirname "$OUTPUT_PATH")"

if [ -z "$TOKEN" ]; then
    echo "[INFO] Logging in as $USERNAME ..."
    TOKEN="$(login_and_get_token)"
fi

if [ -z "$TOKEN" ]; then
    echo "[ERROR] Failed to obtain backend token from $LOGIN_ENDPOINT" >&2
    exit 1
fi

echo "[INFO] Polling backend pose task: $TASK_ID"
echo "[INFO] Endpoint: $STATUS_ENDPOINT_BASE/$TASK_ID"
echo "[INFO] Output: $OUTPUT_PATH"

elapsed=0
while [ "$elapsed" -le "$MAX_POLL_SECONDS" ]; do
    if command -v curl.exe >/dev/null 2>&1; then
        curl.exe -sS -f \
            -H "Authorization: Bearer $TOKEN" \
            "$STATUS_ENDPOINT_BASE/$TASK_ID" \
            -o "$(to_windows_path "$OUTPUT_PATH")"
    else
        curl --silent --show-error --fail \
            -H "Authorization: Bearer $TOKEN" \
            "$STATUS_ENDPOINT_BASE/$TASK_ID" \
            > "$OUTPUT_PATH"
    fi

    status="$(json_field "$OUTPUT_PATH" 'data.status')"
    task_type="$(json_field "$OUTPUT_PATH" 'data.taskType')"
    action_type="$(json_field "$OUTPUT_PATH" 'data.actionType')"
    score="$(json_field "$OUTPUT_PATH" 'data.comprehensiveScore')"

    echo "[INFO] Poll: elapsed=${elapsed}s, status=${status:-done}, taskType=${task_type:-video}, action=${action_type:-unknown}, score=${score:-n/a}"

    if [ -n "$action_type" ]; then
        echo "[OK] Pose task done: taskId=$TASK_ID, action=${action_type}, score=${score:-n/a}"
        exit 0
    fi

    if [ "$status" = "3" ]; then
        error_msg="$(json_field "$OUTPUT_PATH" 'data.errorMsg')"
        echo "[ERROR] Pose task failed: ${error_msg:-unknown error}" >&2
        exit 1
    fi

    sleep "$POLL_INTERVAL_SECONDS"
    elapsed=$((elapsed + POLL_INTERVAL_SECONDS))
done

echo "[ERROR] Pose task polling timed out after ${MAX_POLL_SECONDS}s" >&2
exit 1
