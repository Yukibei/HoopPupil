#!/bin/bash
# ============================================================
# BallShow mobile dev server stop script
# ============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
PID_FILE="$PROJECT_ROOT/logs/mobile.pid"

. "$PROJECT_ROOT/scripts/lib/node-cli.sh"

find_mobile_listen_pids() {
    powershell.exe -NoProfile -Command "[Console]::OutputEncoding = [System.Text.Encoding]::ASCII; Get-NetTCPConnection -LocalPort 5174 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess | Sort-Object -Unique | ForEach-Object { [Console]::WriteLine(\$_) }" 2>/dev/null \
        | tr -d '\r' \
        | sed '/^[[:space:]]*$/d'
}

wait_for_mobile_shutdown() {
    local attempt

    for attempt in 1 2 3 4 5 6; do
        if [ -z "$(find_mobile_listen_pids || true)" ]; then
            return 0
        fi
        sleep 1
    done

    return 1
}

stop_listener_pids() {
    local pids="$1"
    local pid

    while IFS= read -r pid; do
        if [ -z "$pid" ]; then
            continue
        fi
        powershell.exe -NoProfile -Command "Stop-Process -Id $pid -Force" >/dev/null 2>&1 || true
        echo "[OK] Mobile dev server stopped (PID: $pid)."
    done <<< "$pids"
}

LISTEN_PIDS="$(find_mobile_listen_pids || true)"
if [ -n "$LISTEN_PIDS" ]; then
    stop_listener_pids "$LISTEN_PIDS"
    if ! wait_for_mobile_shutdown; then
        echo "[ERROR] Mobile dev server stop timed out. Port 5174 is still occupied."
        exit 1
    fi
    rm -f "$PID_FILE"
    exit 0
fi

if [ ! -f "$PID_FILE" ]; then

    echo "[INFO] No mobile PID file found."
    exit 0
fi

echo "[INFO] No active listener on 5174. Cleaning stale PID file."
rm -f "$PID_FILE"
