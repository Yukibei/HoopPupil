#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
PID_FILE="$PROJECT_ROOT/logs/backend.pid"

is_wsl() {
    grep -qi microsoft /proc/version 2>/dev/null
}

is_windows_host_shell() {
    [ "${OS:-}" = "Windows_NT" ] || command -v powershell.exe >/dev/null 2>&1
}

find_backend_listen_pid() {
    if is_wsl; then
        powershell.exe -NoProfile -Command "(Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess)" \
            | tr -d '\r' \
            | tail -n 1
        return
    fi

    if command -v lsof >/dev/null 2>&1; then
        lsof -ti :8080 2>/dev/null | head -n 1
        return
    fi

    netstat -ano 2>/dev/null | awk '/:8080/ && /LISTEN/ {print $NF; exit}'
}

stop_pid() {
    local pid="$1"
    if [ -z "$pid" ]; then
        return 0
    fi

    if is_wsl || is_windows_host_shell; then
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

is_pid_alive() {
    local pid="$1"
    if [ -z "$pid" ]; then
        return 1
    fi

    if is_wsl || is_windows_host_shell; then
        local alive_pid
        alive_pid="$(
            powershell.exe -NoProfile -Command "(Get-Process -Id $pid -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Id)" \
                | tr -d '\r\n'
        )"
        [ -n "$alive_pid" ]
        return
    fi

    kill -0 "$pid" >/dev/null 2>&1
}

wait_for_stop() {
    local pid="$1"
    local attempt=0
    local max_attempts=20

    while [ "$attempt" -lt "$max_attempts" ]; do
        if ! is_pid_alive "$pid"; then
            return 0
        fi
        sleep 1
        attempt=$((attempt + 1))
    done

    return 1
}

FILE_PID=""
LISTEN_PID="$(find_backend_listen_pid || true)"
if [ -f "$PID_FILE" ]; then
    FILE_PID="$(tr -d '\r\n' < "$PID_FILE")"
fi

TARGET_PID="$LISTEN_PID"
if [ -z "$TARGET_PID" ]; then
    TARGET_PID="$FILE_PID"
fi

if [ -z "$TARGET_PID" ]; then
    echo "[INFO] Backend is not running."
    rm -f "$PID_FILE"
    exit 0
fi

echo "[INFO] Stopping BallShow backend (PID: $TARGET_PID)..."
stop_pid "$TARGET_PID"
if ! wait_for_stop "$TARGET_PID"; then
    echo "[ERROR] Backend process is still running after stop request (PID: $TARGET_PID)."
    exit 1
fi

rm -f "$PID_FILE"
echo "[OK] Backend stopped."
