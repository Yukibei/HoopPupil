#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/sync-uni-config.log"

mkdir -p "${LOG_DIR}"

log() {
  printf '[sync-uni-config] %s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" | tee -a "${LOG_FILE}"
}

sync_file() {
  local source_file="$1"
  local target_file="$2"
  local label="$3"
  local source_rel="${source_file#${ROOT_DIR}/}"
  local target_rel="${target_file#${ROOT_DIR}/}"

  if [[ ! -f "${source_file}" ]]; then
    log "缺少源文件：${source_rel}"
    exit 1
  fi

  if [[ ! -f "${target_file}" ]] || ! cmp -s "${source_file}" "${target_file}"; then
    cp "${source_file}" "${target_file}"
    log "已同步 ${label}：${source_rel} -> ${target_rel}"
    return
  fi

  log "${label} 已一致：${target_rel}"
}

sync_dir() {
  local source_dir="$1"
  local target_dir="$2"
  local label="$3"
  local source_rel="${source_dir#${ROOT_DIR}/}"
  local target_rel="${target_dir#${ROOT_DIR}/}"

  if [[ ! -d "${source_dir}" ]]; then
    log "缺少源目录：${source_rel}"
    exit 1
  fi

  rm -rf "${target_dir}"
  mkdir -p "$(dirname "${target_dir}")"
  cp -R "${source_dir}" "${target_dir}"
  log "已同步 ${label}：${source_rel} -> ${target_rel}"
}

sync_file "${ROOT_DIR}/src/pages.json" "${ROOT_DIR}/pages.json" "页面路由"
sync_file "${ROOT_DIR}/src/manifest.json" "${ROOT_DIR}/manifest.json" "发布配置"
sync_dir "${ROOT_DIR}/src/uni_modules/ballshow-training-camera" "${ROOT_DIR}/uni_modules/ballshow-training-camera" "UTS 插件"
