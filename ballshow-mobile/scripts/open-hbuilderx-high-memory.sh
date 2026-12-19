#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT_DIR="${ROOT_DIR}/scripts"
HBX_SCRIPT_DIR="${SCRIPT_DIR}/hbuilderx"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/open-hbuilderx-high-memory.log"
MAX_OLD_SPACE_SIZE="${BALLSHOW_HBUILDERX_NODE_MAX_OLD_SPACE_SIZE:-8192}"
NODE_OPTIONS_VALUE="${BALLSHOW_HBUILDERX_NODE_OPTIONS:---max-old-space-size=${MAX_OLD_SPACE_SIZE}}"
ACTION="${1:-open}"

# shellcheck source=/dev/null
source "${HBX_SCRIPT_DIR}/common.sh"

mkdir -p "${LOG_DIR}"
exec > >(tee "${LOG_FILE}") 2>&1

log() {
  echo "[open-hbuilderx-high-memory] $*"
}

fail() {
  log "错误：$*" >&2
  exit 1
}

is_hbuilderx_running() {
  powershell.exe -NoProfile -NonInteractive -Command \
    '$count = @(Get-Process HBuilderX -ErrorAction SilentlyContinue).Count; Write-Output $count' \
    2>/dev/null | tr -d '\r' | grep -qE '^[1-9][0-9]*$'
}

main() {
  local cli_windows_path=""
  local cli_wsl_path=""
  local hbx_root_windows=""
  local hbx_exe_windows=""
  local project_windows_path=""

  bash "${SCRIPT_DIR}/assert-hbuilderx-home.sh"

  command -v powershell.exe >/dev/null 2>&1 || fail "未找到 powershell.exe，无法启动 HBuilderX"

  cli_windows_path="$(resolve_hbuilderx_cli_windows || true)"
  [[ -n "${cli_windows_path}" ]] || fail "未找到 HBuilderX cli.exe"

  cli_wsl_path="$(to_wsl_path "${cli_windows_path}")"
  hbx_root_windows="$(resolve_hbuilderx_root_windows "${cli_windows_path}")"
  hbx_exe_windows="${hbx_root_windows}\\HBuilderX.exe"
  project_windows_path="$(to_windows_path "${ROOT_DIR}")"

  if [[ "${ACTION}" == "--restart" || "${ACTION}" == "restart" ]]; then
    log "正在关闭现有 HBuilderX 进程，以便新内存参数生效..."
    stop_hbuilderx_process_tree || true
  elif is_hbuilderx_running; then
    log "检测到 HBuilderX 已在运行。当前脚本不会强制关闭，以免丢失未保存内容。"
    log "请先手动关闭 HBuilderX，或确认已保存后执行：bash scripts/open-hbuilderx-high-memory.sh --restart"
    exit 0
  fi

  export BALLSHOW_HBX_EXE_WINDOWS="${hbx_exe_windows}"
  export BALLSHOW_HBX_ROOT_WINDOWS="${hbx_root_windows}"
  export BALLSHOW_HBX_NODE_OPTIONS="${NODE_OPTIONS_VALUE}"
  export BALLSHOW_HBX_HOME="${HBUILDERX_HOME:-${hbx_root_windows}}"

  log "启动 HBuilderX：${hbx_exe_windows}"
  log "NODE_OPTIONS=${NODE_OPTIONS_VALUE}"

  powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command '
$ErrorActionPreference = "Stop"
$env:NODE_OPTIONS = $env:BALLSHOW_HBX_NODE_OPTIONS
$env:HBUILDERX_HOME = $env:BALLSHOW_HBX_HOME
Start-Process -FilePath $env:BALLSHOW_HBX_EXE_WINDOWS -WorkingDirectory $env:BALLSHOW_HBX_ROOT_WINDOWS
' | tr -d '\r'

  sleep 3
  "${cli_wsl_path}" project open --path "${project_windows_path}" || true
  log "已打开项目：${project_windows_path}"
  log "后续请在这个 HBuilderX 窗口里重新执行云打包。"
}

main
