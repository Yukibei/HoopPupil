#!/usr/bin/env bash
set -euo pipefail
scripts=$(cd "$(dirname "$0")" && pwd)
source "$scripts/lib/dispatch.sh"
ballshow_reexec_in_git_bash_if_needed "$scripts/agent.sh" "$@"
cd "$scripts/../ballshow-agent-service"
port=${BALLSHOW_AGENT_PORT:-18001}
url="http://127.0.0.1:$port/health"
log=../logs/agent.log

ready() {
    curl -fsS --max-time 2 "$url" 2>/dev/null | grep -q 'ballshow-agent-v1'
}

case ${1:-} in
    test)
        mkdir -p ../logs
        uv run --locked -m unittest discover -s tests >> ../logs/agent-test.log 2>&1 ;;
    status) ready ;;
    start)
        if ready; then exit 0; fi
        mkdir -p ../logs
        uv sync --locked >> "$log" 2>&1
        nohup uv run --no-sync -m uvicorn main:app --host 127.0.0.1 --port "$port" --no-access-log >> "$log" 2>&1 </dev/null &
        launcher=$!
        for attempt in {1..45}; do
            if ready; then echo "[OK] Agent: $url"; exit 0; fi
            kill -0 "$launcher" 2>/dev/null || break
            sleep 1
        done
        echo "[ERROR] Agent startup failed. See $log" >&2
        exit 1 ;;
    stop)
        if ! ready; then exit 0; fi
        if command -v powershell.exe >/dev/null; then
            export BALLSHOW_AGENT_PORT=$port
            powershell.exe -NoProfile -Command '
                $owner = (Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort $env:BALLSHOW_AGENT_PORT -State Listen).OwningProcess
                $process = Get-CimInstance Win32_Process -Filter "ProcessId=$owner"
                if ($process.CommandLine -notmatch "uvicorn main:app") { exit 1 }
                Stop-Process -Id $owner -ErrorAction Stop'
        else
            pid=$(lsof -t -iTCP@127.0.0.1:"$port" -sTCP:LISTEN)
            ps -p "$pid" -o args= | grep -q 'uvicorn main:app'
            kill "$pid"
        fi ;;
    *) echo 'Usage: bash scripts/agent.sh start|stop|status|test' >&2; exit 2 ;;
esac
