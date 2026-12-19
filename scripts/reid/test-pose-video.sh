#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
VIDEO_PATH="${1:-}"
OUTPUT_PATH="${2:-$PROJECT_ROOT/logs/pose-test.json}"

is_wsl() {
    grep -qi microsoft /proc/version 2>/dev/null
}

resolve_default_endpoint() {
    if is_wsl; then
        local host_ip
        host_ip="$(awk '/nameserver/ {print $2; exit}' /etc/resolv.conf 2>/dev/null)"
        if [ -n "$host_ip" ]; then
            printf 'http://%s:8000/pose/analyze/video\n' "$host_ip"
            return
        fi
    fi
    printf 'http://127.0.0.1:8000/pose/analyze/video\n'
}

ENDPOINT="${BALLSHOW_POSE_VIDEO_ENDPOINT:-$(resolve_default_endpoint)}"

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

if [ -z "$VIDEO_PATH" ]; then
    VIDEO_PATH="$(find "$PROJECT_ROOT" -maxdepth 1 -type f \( -iname '*.mp4' -o -iname '*.mov' -o -iname '*.avi' \) | head -n 1)"
fi

if [ ! -f "$VIDEO_PATH" ]; then
    echo "[ERROR] Video file not found: $VIDEO_PATH" >&2
    exit 1
fi

mkdir -p "$(dirname "$OUTPUT_PATH")"

echo "[INFO] Requesting pose video analysis..."
echo "[INFO] Video: $VIDEO_PATH"
echo "[INFO] Output: $OUTPUT_PATH"

if command -v curl.exe >/dev/null 2>&1; then
    curl.exe -sS -f -X POST -F "file=@$(to_windows_path "$VIDEO_PATH")" "$ENDPOINT" -o "$(to_windows_path "$OUTPUT_PATH")"
else
    curl --silent --show-error --fail -X POST -F "file=@$VIDEO_PATH" "$ENDPOINT" > "$OUTPUT_PATH"
fi

echo "[OK] Saved: $OUTPUT_PATH"
