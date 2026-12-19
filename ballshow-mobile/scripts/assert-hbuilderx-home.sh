#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")/.."

EXPECTED_HBUILDERX_HOME="${BALLSHOW_EXPECTED_HBUILDERX_HOME:-E:/HBuilderX}"

load_env_local() {
  if [[ ! -f .env.local ]]; then
    return 0
  fi

  while IFS='=' read -r key value; do
    [[ -n "${key}" ]] || continue
    [[ "${key}" == \#* ]] && continue
    if [[ "${key}" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
      value="${value%$'\r'}"
      value="${value%\"}"
      value="${value#\"}"
      export "${key}=${value}"
    fi
  done < .env.local
}

normalize_path() {
  printf '%s\n' "$1" | sed -E 's#\\#/#g; s#/*$##'
}

to_posix_path() {
  local input_path="$1"

  if command -v cygpath >/dev/null 2>&1; then
    cygpath -u "${input_path}"
    return 0
  fi

  if command -v wslpath >/dev/null 2>&1; then
    wslpath -u "${input_path}"
    return 0
  fi

  printf '%s\n' "${input_path}" | sed -E 's#\\#/#g; s#^([A-Za-z]):#/\L\1#'
}

fail() {
  echo "[assert-hbuilderx-home] $*" >&2
  exit 1
}

load_env_local

[[ -n "${HBUILDERX_HOME:-}" ]] || fail "缺少 HBUILDERX_HOME，请在 .env.local 固定为 ${EXPECTED_HBUILDERX_HOME}"

ACTUAL="$(normalize_path "${HBUILDERX_HOME}")"
EXPECTED="$(normalize_path "${EXPECTED_HBUILDERX_HOME}")"

if [[ "${ACTUAL}" != "${EXPECTED}" ]]; then
  fail "拒绝使用非预期 HBuilderX：HBUILDERX_HOME=${HBUILDERX_HOME}，期望 ${EXPECTED_HBUILDERX_HOME}"
fi

ACTUAL_POSIX="$(to_posix_path "${HBUILDERX_HOME}")"
if [[ ! -d "${ACTUAL_POSIX}" ]]; then
  fail "HBUILDERX_HOME 指向的目录不存在：${HBUILDERX_HOME}"
fi

echo "[assert-hbuilderx-home] HBuilderX 路径已固定：${HBUILDERX_HOME}"
