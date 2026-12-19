#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
VIDEO_PATH="${1:-}"
OUTPUT_PATH="${2:-$PROJECT_ROOT/logs/backend-pose-test.json}"
ENDPOINT="${BALLSHOW_BACKEND_POSE_VIDEO_ENDPOINT:-http://127.0.0.1:8080/pose/analyze/video}"
MAX_TIME_SECONDS="${BALLSHOW_BACKEND_POSE_VIDEO_MAX_TIME_SECONDS:-420}"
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

pick_default_video() {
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

echo "[INFO] Requesting backend pose video analysis..."
echo "[INFO] Endpoint: $ENDPOINT"
echo "[INFO] Video: $VIDEO_PATH"
echo "[INFO] Output: $OUTPUT_PATH"

if command -v curl.exe >/dev/null 2>&1; then
    curl.exe -sS -f --max-time "$MAX_TIME_SECONDS" \
        -X POST \
        -H "Authorization: Bearer $TOKEN" \
        -F "video=@$(to_windows_path "$VIDEO_PATH")" \
        "$ENDPOINT" \
        -o "$(to_windows_path "$OUTPUT_PATH")"
else
    curl --silent --show-error --fail --max-time "$MAX_TIME_SECONDS" \
        -X POST \
        -H "Authorization: Bearer $TOKEN" \
        -F "video=@$VIDEO_PATH" \
        "$ENDPOINT" \
        > "$OUTPUT_PATH"
fi

echo "[OK] Saved: $OUTPUT_PATH"
