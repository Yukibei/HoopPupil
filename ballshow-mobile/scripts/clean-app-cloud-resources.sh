#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/clean-app-cloud-resources.log"
ARCHIVE_DIR="$(cd "${ROOT_DIR}/.." && pwd)/tmp/ballshow-mobile-cloud-pack-excluded"

mkdir -p "${LOG_DIR}" "${ARCHIVE_DIR}"

log() {
  printf '[clean-app-cloud-resources] %s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" | tee -a "${LOG_FILE}"
}

assert_inside_root() {
  local target="$1"
  local resolved_target
  local resolved_root

  resolved_root="$(cd "${ROOT_DIR}" && pwd -P)"
  if [[ -e "${target}" ]]; then
    resolved_target="$(cd "$(dirname "${target}")" && pwd -P)/$(basename "${target}")"
  else
    resolved_target="$(cd "$(dirname "${target}")" && pwd -P)/$(basename "${target}")"
  fi

  case "${resolved_target}" in
    "${resolved_root}"/*) ;;
    *) echo "拒绝清理项目外路径：${target}" >&2; exit 1 ;;
  esac
}

remove_path() {
  local relative_path="$1"
  local target="${ROOT_DIR}/${relative_path}"

  if [[ ! -e "${target}" ]]; then
    return 0
  fi

  assert_inside_root "${target}"
  rm -rf "${target}"
  log "已清理：${relative_path}"
}

archive_duplicate_model() {
  local source="${ROOT_DIR}/basketball_detector_full_e5.tflite"
  local canonical="${ROOT_DIR}/src/uni_modules/ballshow-training-camera/utssdk/app-android/assets/basketball_detector_full_e5.tflite"
  local archived="${ARCHIVE_DIR}/basketball_detector_full_e5.tflite"

  if [[ ! -f "${source}" ]]; then
    return 0
  fi

  if [[ ! -f "${canonical}" ]]; then
    log "保留根目录篮球模型：缺少 UTS 插件正式模型"
    return 0
  fi

  if ! cmp -s "${source}" "${canonical}"; then
    log "保留根目录篮球模型：内容与 UTS 插件正式模型不一致"
    return 0
  fi

  assert_inside_root "${source}"
  mkdir -p "${ARCHIVE_DIR}"
  mv -f "${source}" "${archived}"
  log "已移出重复模型：basketball_detector_full_e5.tflite -> ${archived}"
}

remove_path "dist/debug"
remove_path "dist/dev"
remove_path "dist/cache"
remove_path "dist/local-build"
remove_path "logs/app-plus-size-check.zip"
remove_path "src/uni_modules/ballshow-training-camera/utssdk/app-android/assets/efficientdet_lite0.tflite"
remove_path "uni_modules/ballshow-training-camera/utssdk/app-android/assets/efficientdet_lite0.tflite"
archive_duplicate_model
