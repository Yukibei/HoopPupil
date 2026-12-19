#!/bin/bash
# 本地全栈健康检查：任一服务不可用时以非 0 退出，供接手者或自动化直接判断。

set -uo pipefail

REID_PORT="${BALLSHOW_REID_PORT:-18000}"
failures=0

report() {
    local name="$1"
    local target="$2"
    local healthy="$3"
    if [ "$healthy" = "1" ]; then
        printf '  [UP]   %-10s %s\n' "$name" "$target"
    else
        printf '  [DOWN] %-10s %s\n' "$name" "$target"
        failures=$((failures + 1))
    fi
}

tcp_open() {
    (exec 3<>"/dev/tcp/127.0.0.1/$1") >/dev/null 2>&1 && echo 1 || echo 0
}

http_ok() {
    local code
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$1" 2>/dev/null || true)"
    [ "$code" = "200" ] && echo 1 || echo 0
}

reid_ready() {
    curl -fsS --max-time 5 "http://127.0.0.1:$REID_PORT/health" 2>/dev/null | grep -q '"reidReady":true' && echo 1 || echo 0
}

echo "BallShow 本地服务状态"
report "MySQL" "127.0.0.1:3306" "$(tcp_open 3306)"
report "Redis" "127.0.0.1:6379" "$(tcp_open 6379)"
report "ReID" "http://localhost:$REID_PORT/health" "$(reid_ready)"
agent_ready=0
bash "$(dirname "$0")/../agent.sh" status && agent_ready=1
report "Agent" "http://127.0.0.1:${BALLSHOW_AGENT_PORT:-18001}/health" "$agent_ready"
report "后端" "http://localhost:8080" "$(http_ok http://127.0.0.1:8080/captchaImage)"
report "管理Web" "http://localhost/" "$(http_ok http://127.0.0.1/)"
report "H5" "http://localhost:5174/" "$(http_ok http://127.0.0.1:5174/)"

if [ "$failures" -gt 0 ]; then
    echo "[WARN] $failures 项不可用，日志见 logs/。"
    exit 1
fi
echo "[OK] 全部服务可用。"
