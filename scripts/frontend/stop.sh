#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
PID_FILE="$PROJECT_ROOT/logs/frontend.pid"
PORT="80"

source "$PROJECT_ROOT/scripts/lib/node-cli.sh"

is_windows_host_shell() {
    [ "${OS:-}" = "Windows_NT" ] || command -v powershell.exe >/dev/null 2>&1
}

find_port_pid() {
    if ballshow_is_wsl || is_windows_host_shell; then
        powershell.exe -NoProfile -Command "(Get-NetTCPConnection -State Listen -LocalPort $PORT -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -First 1)" \
            | tr -d '\r\n'
        return
    fi

    if command -v lsof >/dev/null 2>&1; then
        lsof -ti "tcp:$PORT" 2>/dev/null | head -n 1
        return
    fi

    netstat -ano 2>/dev/null | awk '/:80/ && /LISTEN/ {print $NF; exit}'
}

is_pid_alive() {
    local pid="$1"
    if [ -z "$pid" ]; then
        return 1
    fi

    if ballshow_is_wsl || is_windows_host_shell; then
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

get_process_command_line() {
    local pid="$1"
    if [ -z "$pid" ]; then
        return 1
    fi

    if ballshow_is_wsl || is_windows_host_shell; then
        powershell.exe -NoProfile -Command "(Get-CimInstance Win32_Process -Filter \"ProcessId = $pid\" -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty CommandLine)" \
            | tr -d '\r'
        return
    fi

    ps -p "$pid" -o args= 2>/dev/null || true
}

is_frontend_process_pid() {
    local pid="$1"
    local command_line

    if [ -z "$pid" ]; then
        return 1
    fi

    command_line="$(get_process_command_line "$pid" || true)"
    [[ "$command_line" == *"vite/bin/vite.js"* || "$command_line" == *"vite\\bin\\vite.js"* ]]
}

stop_pid() {
    local pid="$1"
    if [ -z "$pid" ]; then
        return 1
    fi

    echo "[INFO] Stopping frontend service (PID: $pid)..."

    if ballshow_is_wsl || is_windows_host_shell; then
        cmd.exe /c "taskkill /PID $pid /T /F" >/dev/null 2>&1 || true
        powershell.exe -NoProfile -Command "Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue" >/dev/null 2>&1 || true
        return 0
    fi

    kill "$pid" >/dev/null 2>&1 || true
    sleep 2
    if kill -0 "$pid" >/dev/null 2>&1; then
        kill -9 "$pid" >/dev/null 2>&1 || true
    fi
    return 0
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
LISTEN_PID="$(find_port_pid || true)"
if [ -f "$PID_FILE" ]; then
    FILE_PID="$(tr -d '\r\n' < "$PID_FILE")"
fi

TARGET_PID="$LISTEN_PID"
if [ -z "$TARGET_PID" ] && [ -n "$FILE_PID" ] && is_frontend_process_pid "$FILE_PID"; then
    TARGET_PID="$FILE_PID"
fi

if [ -z "$TARGET_PID" ] && [ -n "$FILE_PID" ] && ! is_frontend_process_pid "$FILE_PID"; then
    echo "[WARN] Ignoring stale frontend PID file: $FILE_PID"
    rm -f "$PID_FILE"
fi

if [ -z "$TARGET_PID" ]; then
    echo "[INFO] Frontend service is not running."
    rm -f "$PID_FILE"
    exit 0
fi

stop_pid "$TARGET_PID"

if ! wait_for_stop "$TARGET_PID"; then
    echo "[ERROR] Frontend process is still running after stop request (PID: $TARGET_PID)."
    exit 1
fi

rm -f "$PID_FILE"
echo "[OK] Frontend service stopped."
