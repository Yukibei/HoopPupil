#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
VIDEO_PATH="${1:-}"
OUTPUT_PATH="${2:-$PROJECT_ROOT/logs/backend-clip-task.json}"
DEFAULT_CLIP_CONFIG='{"mode":"segments","segments":[{"startSec":0,"endSec":4,"speed":1}]}'
CLIP_CONFIG="${3:-${BALLSHOW_BACKEND_CLIP_CONFIG:-$DEFAULT_CLIP_CONFIG}}"
CREATE_ENDPOINT="${BALLSHOW_BACKEND_CLIP_CREATE_ENDPOINT:-http://127.0.0.1:8080/basketball/ai-video/clip-task/create}"
STATUS_ENDPOINT_BASE="${BALLSHOW_BACKEND_CLIP_STATUS_ENDPOINT:-http://127.0.0.1:8080/basketball/ai-video/clip-task/status}"
MAX_POLL_SECONDS="${BALLSHOW_BACKEND_CLIP_MAX_POLL_SECONDS:-900}"
POLL_INTERVAL_SECONDS="${BALLSHOW_BACKEND_CLIP_POLL_INTERVAL_SECONDS:-5}"
LOGIN_ENDPOINT="${BALLSHOW_BACKEND_LOGIN_ENDPOINT:-http://127.0.0.1:8080/login}"
USERNAME="${BALLSHOW_BACKEND_USERNAME:-admin}"
PASSWORD="${BALLSHOW_BACKEND_PASSWORD:-admin123}"
TOKEN="${BALLSHOW_BACKEND_TOKEN:-}"
CLIENT_HEADER_NAME="${BALLSHOW_BACKEND_CLIENT_HEADER_NAME:-X-Ballshow-Client}"
CLIENT_HEADER_VALUE="${BALLSHOW_BACKEND_CLIENT_HEADER_VALUE:-app-plus}"
CREATE_RESPONSE_PATH="${PROJECT_ROOT}/logs/backend-clip-task.create.json"

to_windows_path() {
    if [[ "$1" =~ ^/([a-zA-Z])/(.*)$ ]]; then
        local drive="${BASH_REMATCH[1]}"
        local rest="${BASH_REMATCH[2]//\//\\}"
        printf '%s:\\%s\n' "${drive^^}" "$rest"
        return
    fi
    if command -v cygpath >/dev/null 2>&1; then
        cygpath -w "$1"
        return
    fi
    if command -v wslpath >/dev/null 2>&1; then
        wslpath -w "$1"
        return
    fi
    printf '%s\n' "$1"
}

pick_default_video() {
    local candidate
    candidate="$(find "$PROJECT_ROOT/ballshow-reid-service/output" -type f \( -iname '*.mp4' -o -iname '*.mov' -o -iname '*.avi' \) | head -n 1)"
    if [ -n "$candidate" ]; then
        printf '%s\n' "$candidate"
        return
    fi
    find "$PROJECT_ROOT" -maxdepth 1 -type f \( -iname '*.mp4' -o -iname '*.mov' -o -iname '*.avi' \) | head -n 1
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
            -H "$CLIENT_HEADER_NAME: $CLIENT_HEADER_VALUE" \
            -d "$payload" \
            "$LOGIN_ENDPOINT")"
    else
        response="$(curl --silent --show-error --fail \
            -H "Content-Type: application/json" \
            -H "$CLIENT_HEADER_NAME: $CLIENT_HEADER_VALUE" \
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

if [ -z "$VIDEO_PATH" ]; then
    VIDEO_PATH="$(pick_default_video)"
fi

if [ ! -f "$VIDEO_PATH" ]; then
    echo "[ERROR] Video file not found: $VIDEO_PATH" >&2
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

echo "[INFO] Creating backend clip task..."
echo "[INFO] Endpoint: $CREATE_ENDPOINT"
echo "[INFO] Video: $VIDEO_PATH"
echo "[INFO] Config: $CLIP_CONFIG"

if command -v curl.exe >/dev/null 2>&1; then
    curl.exe -sS -f \
        -X POST \
        -H "Authorization: Bearer $TOKEN" \
        -F "video=@$(to_windows_path "$VIDEO_PATH")" \
        -F "clipType=trim" \
        -F "config=$CLIP_CONFIG" \
        "$CREATE_ENDPOINT" \
        -o "$(to_windows_path "$CREATE_RESPONSE_PATH")"
else
    curl --silent --show-error --fail \
        -X POST \
        -H "Authorization: Bearer $TOKEN" \
        -F "video=@$VIDEO_PATH" \
        -F "clipType=trim" \
        -F "config=$CLIP_CONFIG" \
        "$CREATE_ENDPOINT" \
        > "$CREATE_RESPONSE_PATH"
fi

TASK_ID="$(json_field "$CREATE_RESPONSE_PATH" 'data')"
if [ -z "$TASK_ID" ]; then
    echo "[ERROR] Failed to parse clip task id from: $CREATE_RESPONSE_PATH" >&2
    exit 1
fi

echo "[INFO] Clip task created: $TASK_ID"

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
    phase="$(json_field "$OUTPUT_PATH" 'data.phase')"
    progress="$(json_field "$OUTPUT_PATH" 'data.progress')"

    echo "[INFO] Poll: elapsed=${elapsed}s, status=${status:-unknown}, phase=${phase:-unknown}, progress=${progress:-0}"

    if [ "$status" = "2" ]; then
        output_url="$(json_field "$OUTPUT_PATH" 'data.outputVideoUrl')"
        event_count="$(json_field "$OUTPUT_PATH" 'data.eventCount')"
        echo "[OK] Clip task done: taskId=$TASK_ID, output=${output_url:-n/a}, eventCount=${event_count:-0}"
        exit 0
    fi

    if [ "$status" = "3" ]; then
        error_msg="$(json_field "$OUTPUT_PATH" 'data.errorMsg')"
        echo "[ERROR] Clip task failed: ${error_msg:-unknown error}" >&2
        exit 1
    fi

    sleep "$POLL_INTERVAL_SECONDS"
    elapsed=$((elapsed + POLL_INTERVAL_SECONDS))
done

echo "[ERROR] Clip task polling timed out after ${MAX_POLL_SECONDS}s" >&2
exit 1
