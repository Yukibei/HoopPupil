#!/usr/bin/env bash

set -euo pipefail

load_hbuilderx_env_local() {
  local root_dir="${ROOT_DIR:-}"
  local env_file=""

  [[ -n "${root_dir}" ]] || return 0
  env_file="${root_dir}/.env.local"
  [[ -f "${env_file}" ]] || return 0

  while IFS='=' read -r key value; do
    [[ -n "${key}" ]] || continue
    [[ "${key}" == \#* ]] && continue
    if [[ "${key}" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
      value="${value%$'\r'}"
      value="${value%\"}"
      value="${value#\"}"
      export "${key}=${value}"
    fi
  done < "${env_file}"
}

load_hbuilderx_env_local

to_windows_path() {
  local posix_path="$1"

  if [[ "${posix_path}" =~ ^[A-Za-z]:[\\/].* ]]; then
    printf '%s\n' "${posix_path}"
    return 0
  fi

  if [[ "${posix_path}" =~ ^/mnt/([A-Za-z])/(.*)$ || "${posix_path}" =~ ^/([A-Za-z])/(.*)$ ]]; then
    local drive
    local rest
    drive="$(printf '%s\n' "${BASH_REMATCH[1]}" | tr '[:lower:]' '[:upper:]')"
    rest="$(printf '%s\n' "${BASH_REMATCH[2]}" | sed 's#/#\\#g')"
    printf '%s:\\%s\n' "${drive}" "${rest}"
    return 0
  fi

  if command -v wslpath >/dev/null 2>&1; then
    wslpath -w "${posix_path}"
    return 0
  fi

  if command -v cygpath >/dev/null 2>&1; then
    cygpath -w "${posix_path}"
    return 0
  fi

  printf '%s\n' "${posix_path}"
}

to_wsl_path() {
  local windows_path="$1"

  if command -v wslpath >/dev/null 2>&1; then
    wslpath -u "${windows_path}"
    return 0
  fi

  if command -v cygpath >/dev/null 2>&1; then
    cygpath -u "${windows_path}"
    return 0
  fi

  local normalized
  normalized="$(printf '%s\n' "${windows_path}" | sed 's#\\#/#g')"

  if [[ "${normalized}" =~ ^([A-Za-z]):/(.*)$ ]]; then
    local drive
    local rest
    local mnt_path
    local git_bash_path
    drive="$(printf '%s\n' "${BASH_REMATCH[1]}" | tr '[:upper:]' '[:lower:]')"
    rest="${BASH_REMATCH[2]}"
    mnt_path="/mnt/${drive}/${rest}"
    git_bash_path="/${drive}/${rest}"

    if [[ -e "${mnt_path}" ]]; then
      printf '%s\n' "${mnt_path}"
      return 0
    fi

    if [[ -e "${git_bash_path}" || ! -d "/mnt/${drive}" ]]; then
      printf '%s\n' "${git_bash_path}"
      return 0
    fi

    printf '%s\n' "${mnt_path}"
    return 0
  fi

  printf '%s\n' "${normalized}"
}

normalize_windows_json_path() {
  local windows_path="$1"
  printf '%s\n' "${windows_path}" | sed 's#\\#/#g'
}

windows_dirname() {
  local windows_path="$1"
  printf '%s\n' "${windows_path}" | sed -E 's#[\\/][^\\/]+$##'
}

resolve_running_hbuilderx_cli_windows() {
  local powershell_bin="powershell.exe"
  local running_cli=""

  command -v "${powershell_bin}" >/dev/null 2>&1 || return 1

  running_cli="$(
    "${powershell_bin}" -NoProfile -NonInteractive -Command \
      '$processPath = Get-Process HBuilderX -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Path; if ($processPath) { $cliPath = Join-Path (Split-Path -Parent $processPath) "cli.exe"; if (Test-Path $cliPath) { Write-Output $cliPath } }' \
      2>/dev/null | tr -d '\r' | sed -n '1p'
  )"

  [[ -n "${running_cli}" ]] || return 1
  printf '%s\n' "${running_cli}"
}

resolve_hbuilderx_cli_windows() {
  local override_windows="${BALLSHOW_HBUILDERX_CLI_WINDOWS_PATH:-}"
  local fixed_home="${HBUILDERX_HOME:-}"
  local candidates_windows=(
    'E:\HBuilderX\cli.exe'
    'D:\HBuilderX\cli.exe'
    'C:\HBuilderX\cli.exe'
    'C:\Program Files\HBuilderX\cli.exe'
  )
  local candidate_windows
  local candidate_wsl

  if [[ -n "${override_windows}" ]]; then
    candidate_wsl="$(to_wsl_path "${override_windows}")"
    if [[ -f "${candidate_wsl}" ]]; then
      printf '%s\n' "${override_windows}"
      return 0
    fi
  fi

  if [[ -n "${fixed_home}" ]]; then
    local normalized_home
    normalized_home="$(printf '%s\n' "${fixed_home}" | sed 's#/#\\#g; s#\\*$##')"
    candidate_windows="${normalized_home}\\cli.exe"
    candidate_wsl="$(to_wsl_path "${candidate_windows}")"
    if [[ -f "${candidate_wsl}" ]]; then
      printf '%s\n' "${candidate_windows}"
      return 0
    fi
  fi

  candidate_windows="$(resolve_running_hbuilderx_cli_windows || true)"
  if [[ -n "${candidate_windows}" ]]; then
    candidate_wsl="$(to_wsl_path "${candidate_windows}")"
    if [[ -f "${candidate_wsl}" ]]; then
      printf '%s\n' "${candidate_windows}"
      return 0
    fi
  fi

  for candidate_windows in "${candidates_windows[@]}"; do
    candidate_wsl="$(to_wsl_path "${candidate_windows}")"
    if [[ -f "${candidate_wsl}" ]]; then
      printf '%s\n' "${candidate_windows}"
      return 0
    fi
  done

  return 1
}

resolve_hbuilderx_root_windows() {
  local cli_windows_path="$1"
  windows_dirname "${cli_windows_path}"
}

prepend_hbuilderx_node_to_path() {
  local cli_windows_path="$1"
  local hbx_root_windows=""
  local hbx_root_wsl=""
  local node_dir_wsl=""

  hbx_root_windows="$(resolve_hbuilderx_root_windows "${cli_windows_path}")"
  hbx_root_wsl="$(to_wsl_path "${hbx_root_windows}")"
  node_dir_wsl="${hbx_root_wsl}/plugins/node"

  [[ -f "${node_dir_wsl}/node.exe" ]] || return 1

  case ":${PATH}:" in
    *":${node_dir_wsl}:"*) ;;
    *) export PATH="${node_dir_wsl}:${PATH}" ;;
  esac

  if command -v cmd.exe >/dev/null 2>&1; then
    case ":${WSLENV:-}:" in
      *":PATH/l:"*) ;;
      *) export WSLENV="PATH/l${WSLENV:+:${WSLENV}}" ;;
    esac
  fi
}

get_windows_node_first_path() {
  if command -v cmd.exe >/dev/null 2>&1; then
    cmd.exe /d /s /c "where node" 2>/dev/null | tr -d '\r' | sed -n '1p'
    return 0
  fi

  command -v node || true
}

stop_hbuilderx_process_tree() {
  local powershell_bin="powershell.exe"

  command -v "${powershell_bin}" >/dev/null 2>&1 || return 0

  "${powershell_bin}" -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command '
$ErrorActionPreference = "SilentlyContinue"
$processes = @(Get-CimInstance Win32_Process)
$roots = @($processes | Where-Object { $_.Name -eq "HBuilderX.exe" })
if ($roots.Count -eq 0) {
  Write-Output "[hbuilderx-process] no-running-hbuilderx"
  exit 0
}

$ids = @{}
foreach ($root in $roots) {
  $ids[[int]$root.ProcessId] = $true
}

$changed = $true
while ($changed) {
  $changed = $false
  foreach ($process in $processes) {
    $parentId = [int]$process.ParentProcessId
    $processId = [int]$process.ProcessId
    if ($ids.ContainsKey($parentId) -and -not $ids.ContainsKey($processId)) {
      $ids[$processId] = $true
      $changed = $true
    }
  }
}

$rootIds = @($roots | ForEach-Object { [int]$_.ProcessId })
$childIds = @($ids.Keys | Where-Object { $rootIds -notcontains [int]$_ } | Sort-Object -Descending)
foreach ($childId in $childIds) {
  Stop-Process -Id ([int]$childId) -Force
}
Start-Sleep -Milliseconds 500
foreach ($rootId in $rootIds) {
  Stop-Process -Id ([int]$rootId) -Force
}
Start-Sleep -Seconds 1

$remaining = @(Get-CimInstance Win32_Process | Where-Object { $_.Name -eq "HBuilderX.exe" })
if ($remaining.Count -gt 0) {
  Write-Output "[hbuilderx-process] stop-incomplete remaining=$($remaining.Count)"
  exit 1
}

Write-Output "[hbuilderx-process] stopped-count=$($ids.Count)"
'
}

read_json_string_value() {
  local json_file="$1"
  local key="$2"

  grep -m1 "\"${key}\"" "${json_file}" | sed -E 's/.*"'${key}'": "([^"]+)".*/\1/'
}

read_hbuilderx_about_package_wsl() {
  local cli_windows_path="$1"
  local hbx_root_windows=""
  local hbx_root_wsl=""

  hbx_root_windows="$(resolve_hbuilderx_root_windows "${cli_windows_path}")"
  hbx_root_wsl="$(to_wsl_path "${hbx_root_windows}")"
  printf '%s\n' "${hbx_root_wsl}/plugins/about/package.json"
}

parse_hbuilderx_major_minor() {
  local version="$1"
  printf '%s\n' "${version}" | sed -E 's/^([0-9]+)\.([0-9]+).*/\1 \2/'
}

hbuilderx_version_gte() {
  local current_version="$1"
  local minimum_version="$2"
  local current_major=""
  local current_minor=""
  local minimum_major=""
  local minimum_minor=""

  read -r current_major current_minor <<<"$(parse_hbuilderx_major_minor "${current_version}")"
  read -r minimum_major minimum_minor <<<"$(parse_hbuilderx_major_minor "${minimum_version}")"

  [[ -n "${current_major}" && -n "${current_minor}" ]] || return 1
  [[ -n "${minimum_major}" && -n "${minimum_minor}" ]] || return 1

  if (( current_major > minimum_major )); then
    return 0
  fi

  if (( current_major < minimum_major )); then
    return 1
  fi

  (( current_minor >= minimum_minor ))
}

extract_peer_plugin_version() {
  local about_package_file="$1"
  local plugin_id="$2"

  grep -m1 "\"${plugin_id}\"" "${about_package_file}" | sed -E 's/.*: "([^"]+)".*/\1/'
}

to_plugin_package_version() {
  local peer_version="$1"

  if [[ "${peer_version}" == *-* ]]; then
    printf '%s\n' "${peer_version}"
    return 0
  fi

  if [[ "${peer_version}" == *.*.*.* ]]; then
    printf '%s-%s\n' "${peer_version%.*}" "${peer_version##*.}"
    return 0
  fi

  printf '%s\n' "${peer_version}"
}
