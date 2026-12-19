#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
PID_FILE="$PROJECT_ROOT/logs/reid.pid"
PORT="${BALLSHOW_REID_PORT:-18000}"

source "$PROJECT_ROOT/scripts/lib/reid-uv.sh"

find_reid_listen_pid() {
    if ballshow_is_wsl; then
        powershell.exe -NoProfile -Command "(Get-NetTCPConnection -LocalPort $PORT -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess)" \
            | tr -d '\r' \
            | grep -E '^[0-9]+$' \
            | head -n 1
        return
    fi

    if command -v lsof >/dev/null 2>&1; then
        lsof -ti ":$PORT" 2>/dev/null | head -n 1
        return
    fi

    netstat -ano 2>/dev/null | awk -v port=":$PORT" '$0 ~ port && /LISTEN/ {print $NF; exit}'
}

check_reid_health() {
    if command -v curl >/dev/null 2>&1; then
        curl -fsS --max-time 3 "http://127.0.0.1:$PORT/health" 2>/dev/null \
            | grep -q '"reidReady"'
        return
    fi
    return 1
}

find_windows_process_pid() {
    local pid="$1"

    powershell.exe -NoProfile -Command "(Get-Process -Id $pid -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Id)" \
        | tr -d '\r' \
        | grep -E '^[0-9]+$' \
        | head -n 1
}

is_windows_host_shell() {
    [ "${OS:-}" = "Windows_NT" ] || command -v powershell.exe >/dev/null 2>&1
}

stop_pid() {
    local pid="$1"
    if [ -z "$pid" ]; then
        return 0
    fi

    if ballshow_is_wsl || is_windows_host_shell; then
        cmd.exe /c "taskkill /PID $pid /F" >/dev/null 2>&1 || true
        powershell.exe -NoProfile -Command "Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue" >/dev/null 2>&1 || true
        return 0
    fi

    kill "$pid" >/dev/null 2>&1 || true
    sleep 2
    if kill -0 "$pid" >/dev/null 2>&1; then
        kill -9 "$pid" >/dev/null 2>&1 || true
    fi
}

wait_until_stopped() {
    local pid="$1"
    local attempt
    local current_pid

    if ballshow_is_wsl || is_windows_host_shell; then
        for attempt in $(seq 1 20); do
            current_pid="$(find_reid_listen_pid || true)"
            if [ -z "$current_pid" ] || [ "$current_pid" != "$pid" ]; then
                return 0
            fi
            sleep 1
        done
        return 1
    fi

    for attempt in $(seq 1 20); do
        current_pid="$(find_reid_listen_pid || true)"
        if [ -z "$current_pid" ] || [ "$current_pid" != "$pid" ]; then
            return 0
        fi
        sleep 1
    done

    return 1
}

FILE_PID=""
LISTEN_PID="$(find_reid_listen_pid || true)"
if [ -f "$PID_FILE" ]; then
    FILE_PID="$(tr -d '\r\n' < "$PID_FILE")"
fi

TARGET_PID="$LISTEN_PID"
if [ -z "$TARGET_PID" ]; then
    TARGET_PID="$FILE_PID"
fi

if [ -z "$TARGET_PID" ]; then
    echo "[INFO] ReID service is not running."
    rm -f "$PID_FILE"
    exit 0
fi

if [ -n "$LISTEN_PID" ] && ! check_reid_health; then
    echo "[ERROR] Refusing to stop non-BallShow service on port $PORT (PID: $LISTEN_PID)."
    exit 1
fi

echo "[INFO] Stopping ReID service (PID: $TARGET_PID)..."
stop_pid "$TARGET_PID"

if ! wait_until_stopped "$TARGET_PID"; then
    echo "[ERROR] ReID service is still listening on port $PORT after stop attempt."
    exit 1
fi

rm -f "$PID_FILE"
echo "[OK] ReID service stopped."
