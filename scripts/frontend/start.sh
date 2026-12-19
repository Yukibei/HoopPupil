#!/usr/bin/env bash
# ============================================================
# BallShow frontend dev server start script (Vue 3 + Vite)
# Port: 80
# Logs: logs/frontend.log
# ============================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
FRONTEND_DIR="$PROJECT_ROOT/ballshow-front/BallShow"
VITE_ENTRY="$FRONTEND_DIR/node_modules/vite/bin/vite.js"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/frontend.log"
ERR_LOG_FILE="$LOG_DIR/frontend.err.log"
PID_FILE="$LOG_DIR/frontend.pid"
START_PS1="$SCRIPT_DIR/start-vite.ps1"

source "$PROJECT_ROOT/scripts/lib/node-cli.sh"

mkdir -p "$LOG_DIR"
cd "$FRONTEND_DIR"

ballshow_require_node

is_windows_host_shell() {
    [ "${OS:-}" = "Windows_NT" ] || command -v powershell.exe >/dev/null 2>&1
}

to_windows_path() {
    local target_path="$1"

    if ballshow_is_wsl; then
        wslpath -w "$target_path"
        return
    fi

    if is_windows_host_shell && command -v cygpath >/dev/null 2>&1; then
        cygpath -w "$target_path"
        return
    fi

    printf '%s\n' "$target_path"
}

find_frontend_listen_pid() {
    if ballshow_is_wsl || is_windows_host_shell; then
        powershell.exe -NoProfile -Command "(Get-NetTCPConnection -LocalPort 80 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess)" \
            | tr -d '\r' \
            | tail -n 1
        return
    fi

    if command -v lsof >/dev/null 2>&1; then
        lsof -ti :80 2>/dev/null | head -n 1
        return
    fi

    netstat -ano 2>/dev/null | awk '/:80/ && /LISTEN/ {print $NF; exit}'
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

if [ -f "$PID_FILE" ]; then
    EXISTING_PID="$(tr -d '\r\n' < "$PID_FILE")"
    if [ -n "$EXISTING_PID" ]; then
        if is_frontend_process_pid "$EXISTING_PID"; then
            echo "[WARN] Frontend service is already running (PID: $EXISTING_PID)"
            echo "[INFO] Run scripts/frontend/stop.sh before restarting."
            exit 0
        fi

        echo "[WARN] Ignoring stale frontend PID file: $EXISTING_PID"
    fi
    rm -f "$PID_FILE"
fi

LISTEN_PID="$(find_frontend_listen_pid || true)"
if [ -n "$LISTEN_PID" ]; then
    if is_frontend_process_pid "$LISTEN_PID"; then
        printf '%s\n' "$LISTEN_PID" > "$PID_FILE"
        echo "[WARN] Frontend service is already running (PID: $LISTEN_PID)."
        echo "[INFO] URL: http://localhost:80"
        exit 0
    fi
    echo "[ERROR] Port 80 is occupied by a non-BallShow service (PID: $LISTEN_PID)."
    exit 1
fi

ballshow_sync_node_modules "$FRONTEND_DIR" "$LOG_FILE"

if [ ! -f "$VITE_ENTRY" ]; then
    echo "[ERROR] Missing Vite entry: $VITE_ENTRY"
    exit 1
fi

if [ ! -f "$START_PS1" ]; then
    echo "[ERROR] Missing frontend launcher: $START_PS1"
    exit 1
fi

echo "[INFO] Starting BallShow frontend dev server..."
echo "[INFO] Log file: $LOG_FILE"
echo "[INFO] Error log file: $ERR_LOG_FILE"

: > "$LOG_FILE"
: > "$ERR_LOG_FILE"

if ballshow_is_wsl; then
    FRONTEND_DIR_WIN="$(to_windows_path "$FRONTEND_DIR")"
    VITE_ENTRY_WIN="$(to_windows_path "$VITE_ENTRY")"
    LOG_FILE_WIN="$(to_windows_path "$LOG_FILE")"
    ERR_LOG_FILE_WIN="$(to_windows_path "$ERR_LOG_FILE")"
    START_PS1_WIN="$(to_windows_path "$START_PS1")"

    # WSL 需由 Windows 侧 Start-Process 派发 node 才能脱离会话；Git Bash 下 node 会继承
    # 命令替换的管道句柄，使脚本永远等不到 EOF，因此 Git Bash 走下方 nohup 分支。
    STARTED_PID="$(powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$START_PS1_WIN" \
        -WorkingDirectory "$FRONTEND_DIR_WIN" \
        -ViteEntryPath "$VITE_ENTRY_WIN" \
        -LogPath "$LOG_FILE_WIN" \
        -ErrorLogPath "$ERR_LOG_FILE_WIN" \
        | tr -d '\r' \
        | tail -n 1)"
else
    nohup node "$VITE_ENTRY" --force >> "$LOG_FILE" 2>> "$ERR_LOG_FILE" &
    STARTED_PID="$!"
fi

LISTEN_PID=""
for _ in $(seq 1 30); do
    LISTEN_PID="$(find_frontend_listen_pid || true)"
    if [ -n "$LISTEN_PID" ]; then
        break
    fi
    sleep 1
done

if [ -z "$LISTEN_PID" ]; then
    rm -f "$PID_FILE"
    echo "[ERROR] Frontend failed to bind port 80."
    echo "[ERROR] Check log file: $LOG_FILE"
    tail -n 120 "$LOG_FILE" || true
    exit 1
fi

printf '%s\n' "$LISTEN_PID" > "$PID_FILE"

echo "[OK] Frontend service started (launcher PID: $STARTED_PID, listener PID: $LISTEN_PID)"
echo "[INFO] URL: http://localhost:80"
