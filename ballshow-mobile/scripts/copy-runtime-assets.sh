#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

if [[ "$#" -lt 1 ]]; then
  echo "用法：bash scripts/copy-runtime-assets.sh <产物目录> [更多产物目录...]" >&2
  exit 1
fi

copy_asset_dir() {
  local source_name="$1"
  local target_dir="$2"
  local destination_dir="${target_dir}/${source_name}"
  local root_source_dir="${ROOT_DIR}/${source_name}"
  local src_source_dir="${ROOT_DIR}/src/${source_name}"

  if [[ ! -d "${root_source_dir}" && ! -d "${src_source_dir}" ]]; then
    return 0
  fi

  rm -rf "${destination_dir}"
  mkdir -p "${destination_dir}"

  if [[ -d "${root_source_dir}" ]]; then
    cp -R "${root_source_dir}/." "${destination_dir}/"
  fi

  if [[ -d "${src_source_dir}" ]]; then
    cp -R "${src_source_dir}/." "${destination_dir}/"
  fi

  if [[ ! -d "${destination_dir}" ]]; then
    echo "资源同步失败：${destination_dir}" >&2
    exit 1
  fi
}

for target_dir in "$@"; do
  if [[ ! -d "${target_dir}" ]]; then
    echo "产物目录不存在：${target_dir}" >&2
    exit 1
  fi

  copy_asset_dir "static" "${target_dir}"
  copy_asset_dir "img" "${target_dir}"
  echo "已同步运行时资源：${target_dir}"
done
