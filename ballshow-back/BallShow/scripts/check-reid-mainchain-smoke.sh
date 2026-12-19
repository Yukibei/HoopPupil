#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
WORKSPACE_ROOT="$(cd "${ROOT_DIR}/../.." && pwd)"
LOG_DIR="${ROOT_DIR}/logs"
LOG_FILE="${LOG_DIR}/check-reid-mainchain-smoke.log"

REID_SERVICE_URL="${BALLSHOW_REID_SERVICE_URL:-http://localhost:8000}"
BACKEND_URL="${BALLSHOW_BACKEND_URL:-http://localhost:8080}"
BACKEND_LOGIN_URL="${BALLSHOW_BACKEND_LOGIN_URL:-${BACKEND_URL}/login}"
BACKEND_USERNAME="${BALLSHOW_BACKEND_USERNAME:-admin}"
BACKEND_PASSWORD="${BALLSHOW_BACKEND_PASSWORD:-admin123}"
REID_CONFIG_TEMPLATE="${BALLSHOW_REID_CONFIG_TEMPLATE:-${WORKSPACE_ROOT}/ballshow-reid-service/configs/service.yml}"
REID_FALLBACK_TEMPLATE="${WORKSPACE_ROOT}/ballshow-reid-service/configs/service.example.yml"
REID_VARIANT_MANIFEST="${BALLSHOW_REID_VARIANT_MANIFEST:-${WORKSPACE_ROOT}/ballshow-reid-service/configs/reid-variants.yml}"
SAMPLE_IMAGE="${BALLSHOW_REID_SMOKE_IMAGE:-${WORKSPACE_ROOT}/ballshow-front/BallShow/src/assets/images/profile.jpg}"
COMPARE_IMAGE="${BALLSHOW_REID_SMOKE_COMPARE_IMAGE:-${WORKSPACE_ROOT}/ballshow-front/BallShow/src/assets/images/profile.jpg}"
TEST_CLASSES="ReidApiClientTest,ReidControllerTest"

STARTED_REID=0
STARTED_BACKEND=0
BACKEND_TOKEN=""
REID_WAS_RUNNING=0
REID_MANAGED=0
BASE_VARIANT_CONFIG=""
OAA_RERANK_OFF_CONFIG=""
OAA_RERANK_ON_CONFIG=""
TEMP_REID_CONFIGS=()

mkdir -p "${LOG_DIR}"
exec > >(tee "${LOG_FILE}") 2>&1

log() {
  echo "[check] $*"
}

fail() {
  echo "[error] $*" >&2
  exit 1
}

cleanup() {
  local exit_code=$?

  if [ "${REID_MANAGED}" = "1" ] && [ -n "${BASE_VARIANT_CONFIG}" ]; then
    log "restore reid service to base + rerank.enabled=false"
    stop_reid_service || true
    start_reid_service_with_config "base-restore" "${BASE_VARIANT_CONFIG}" || true
  fi

  if [ "${STARTED_BACKEND}" = "1" ]; then
    log "stop backend service started by smoke script"
    bash "${WORKSPACE_ROOT}/scripts/backend.sh" stop || true
  fi

  if [ "${#TEMP_REID_CONFIGS[@]}" -gt 0 ]; then
    rm -f "${TEMP_REID_CONFIGS[@]}" || true
  fi
  exit "${exit_code}"
}

trap cleanup EXIT

require_file() {
  local file_path="$1"
  [ -f "${file_path}" ] || fail "missing required file: ${file_path}"
}

require_command() {
  local name="$1"
  command -v "${name}" >/dev/null 2>&1 || fail "missing command: ${name}"
}

is_wsl() {
  [ -n "${WSL_DISTRO_NAME:-}" ] || grep -qi microsoft /proc/version 2>/dev/null
}

use_windows_curl() {
  is_wsl && command -v curl.exe >/dev/null 2>&1
}

to_windows_path() {
  local path="$1"
  if command -v wslpath >/dev/null 2>&1; then
    wslpath -w "${path}"
    return
  fi
  if command -v cygpath >/dev/null 2>&1; then
    cygpath -w "${path}"
    return
  fi
  printf '%s\n' "${path}"
}

find_listen_pid() {
  local port="$1"

  if command -v powershell.exe >/dev/null 2>&1; then
    powershell.exe -NoProfile -Command "(Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess)" \
      | tr -d '\r' \
      | grep -E '^[0-9]+$' \
      | head -n 1
    return
  fi

  if command -v lsof >/dev/null 2>&1; then
    lsof -ti ":${port}" 2>/dev/null | head -n 1
    return
  fi

  netstat -ano 2>/dev/null | awk "/:${port}/ && /LISTEN/ {print \$NF; exit}"
}

replace_section_key() {
  local file_path="$1"
  local section="$2"
  local key="$3"
  local value="$4"
  local temp_file

  temp_file="$(mktemp "${LOG_DIR}/yaml-rewrite.XXXXXX")"
  awk -v section="$section" -v key="$key" -v value="$value" '
    BEGIN {
      in_section = 0
      replaced = 0
      section_seen = 0
    }
    /^[^[:space:]].*:[[:space:]]*$/ {
      if (in_section && !replaced) {
        print "  " key ": " value
        replaced = 1
      }
      current = $1
      sub(/:$/, "", current)
      in_section = (current == section)
      if (in_section) {
        section_seen = 1
      }
    }
    in_section && $1 == key ":" {
      print "  " key ": " value
      replaced = 1
      next
    }
    { print }
    END {
      if (in_section && !replaced) {
        print "  " key ": " value
        replaced = 1
      }
      if (!section_seen) {
        print ""
        print section ":"
        print "  " key ": " value
      }
    }
  ' "${file_path}" > "${temp_file}"
  mv "${temp_file}" "${file_path}"
}

ensure_rerank_section() {
  local file_path="$1"

  if grep -q '^rerank:' "${file_path}"; then
    return
  fi

  cat >> "${file_path}" <<'EOF'

rerank:
  enabled: false
  candidate_top_k: 20
  max_candidate_top_k: 50
  k1: 6
  k2: 2
  lambda_value: 0.5
EOF
}

resolve_reid_config_template() {
  if [ -f "${REID_CONFIG_TEMPLATE}" ]; then
    printf '%s\n' "${REID_CONFIG_TEMPLATE}"
    return
  fi
  if [ -f "${REID_FALLBACK_TEMPLATE}" ]; then
    printf '%s\n' "${REID_FALLBACK_TEMPLATE}"
    return
  fi
  fail "missing reid config template: ${REID_CONFIG_TEMPLATE}"
}

build_variant_config() {
  local variant="$1"
  local template_path="$2"
  local rerank_enabled="${3:-false}"
  local target_path

  target_path="$(mktemp "${LOG_DIR}/reid-${variant}.XXXXXX.yml")"
  cp "${template_path}" "${target_path}"

  replace_section_key "${target_path}" "model" "variant" "${variant}"
  replace_section_key "${target_path}" "model" "fallback_variant" "base"
  replace_section_key "${target_path}" "model" "manifest_file" "${REID_VARIANT_MANIFEST}"
  ensure_rerank_section "${target_path}"
  replace_section_key "${target_path}" "rerank" "enabled" "${rerank_enabled}"

  TEMP_REID_CONFIGS+=("${target_path}")
  printf '%s\n' "${target_path}"
}

stop_reid_service() {
  if [ -f "${WORKSPACE_ROOT}/scripts/reid/stop.sh" ]; then
    bash "${WORKSPACE_ROOT}/scripts/reid/stop.sh"
    return
  fi
  bash "${WORKSPACE_ROOT}/scripts/reid.sh" stop
}

start_reid_service_with_config() {
  local label="$1"
  local config_path="$2"
  local config_arg="$config_path"

  log "start reid service for ${label}: ${config_path}"
  if [ -f "${WORKSPACE_ROOT}/scripts/reid/start.sh" ]; then
    BALLSHOW_REID_CONFIG="${config_path}" bash "${WORKSPACE_ROOT}/scripts/reid/start.sh"
  else
    if is_wsl; then
      config_arg="$(to_windows_path "${config_path}")"
    fi
    BALLSHOW_REID_CONFIG="${config_arg}" bash "${WORKSPACE_ROOT}/scripts/reid.sh" start
  fi
}

switch_reid_variant() {
  local label="$1"
  local config_path="$2"

  REID_MANAGED=1
  stop_reid_service || true
  start_reid_service_with_config "${label}" "${config_path}"
  STARTED_REID=1
  wait_for_http_200 "${REID_SERVICE_URL}/health" "reid service (${label})"
}

http_status() {
  local url="$1"
  if use_windows_curl; then
    curl.exe --silent --show-error --max-time 10 --output NUL --write-out "%{http_code}" "${url}" 2>/dev/null \
      | tr -d '\r\n' || printf '000'
    return
  fi

  curl --silent --show-error --max-time 10 --output /dev/null --write-out "%{http_code}" "${url}" 2>/dev/null || printf '000'
}

wait_for_http_200() {
  local url="$1"
  local name="$2"
  local max_attempts="${3:-30}"
  local sleep_seconds="${4:-2}"
  local attempt
  local status

  for attempt in $(seq 1 "${max_attempts}"); do
    status="$(http_status "${url}")"
    if [ "${status}" = "200" ]; then
      log "${name} ready: ${url}"
      return 0
    fi
    sleep "${sleep_seconds}"
  done

  fail "${name} not ready after ${max_attempts} attempts: ${url}"
}

run_contract_tests() {
  log "run Java contract tests: ${TEST_CLASSES}"
  cd "${ROOT_DIR}"

  if command -v powershell.exe >/dev/null 2>&1 && command -v wslpath >/dev/null 2>&1; then
    local root_dir_win
    root_dir_win="$(wslpath -w "${ROOT_DIR}")"
    powershell.exe -NoProfile -Command "\
      Set-Location '${root_dir_win}'; \
      \$env:JAVA_HOME='C:\\Program Files\\Eclipse Adoptium\\jdk-8.0.462.8-hotspot'; \
      \$env:Path=\"\$env:JAVA_HOME\\bin;\$env:Path\"; \
      mvn --% -pl ballshow-admin,ballshow-basketball -am -Dtest=${TEST_CLASSES} -Dsurefire.failIfNoSpecifiedTests=false test"
    return
  fi

  mvn -pl ballshow-admin,ballshow-basketball -am -Dtest="${TEST_CLASSES}" -Dsurefire.failIfNoSpecifiedTests=false test
}

ensure_reid_service() {
  local existing_pid
  if [ "$(http_status "${REID_SERVICE_URL}/health")" = "200" ]; then
    log "reid service already healthy"
    REID_WAS_RUNNING=1
    return 0
  fi

  existing_pid="$(find_listen_pid 8000 || true)"
  if [ -n "${existing_pid}" ]; then
    log "reid service listener already exists, wait for health"
    REID_WAS_RUNNING=1
    wait_for_http_200 "${REID_SERVICE_URL}/health" "reid service"
    return 0
  fi

  log "start reid service via scripts/reid.sh start"
  bash "${WORKSPACE_ROOT}/scripts/reid.sh" start
  STARTED_REID=1
  wait_for_http_200 "${REID_SERVICE_URL}/health" "reid service"
}

ensure_backend_service() {
  local readiness_url="${BACKEND_URL}/captchaImage"
  local existing_pid
  if [ "$(http_status "${readiness_url}")" = "200" ]; then
    log "backend service already reachable"
    return 0
  fi

  existing_pid="$(find_listen_pid 8080 || true)"
  if [ -n "${existing_pid}" ]; then
    log "backend listener already exists, wait for readiness"
    wait_for_http_200 "${readiness_url}" "backend service"
    return 0
  fi

  log "start backend service via scripts/backend.sh start"
  bash "${WORKSPACE_ROOT}/scripts/backend.sh" start
  STARTED_BACKEND=1
  wait_for_http_200 "${readiness_url}" "backend service"
}

extract_token() {
  tr -d '\r\n ' | sed -n 's/.*"token":"\([^"]*\)".*/\1/p'
}

login_backend() {
  local payload
  local response

  payload=$(printf '{"username":"%s","password":"%s","code":"","uuid":""}' "${BACKEND_USERNAME}" "${BACKEND_PASSWORD}")
  log "login backend for protected reid endpoints"

  if use_windows_curl; then
    response="$(
      curl.exe --silent --show-error --max-time 30 \
        -H "Content-Type: application/json" \
        -d "${payload}" \
        "${BACKEND_LOGIN_URL}" | tr -d '\r\n'
    )"
  else
    response="$(
      curl --silent --show-error --max-time 30 \
        -H "Content-Type: application/json" \
        -d "${payload}" \
        "${BACKEND_LOGIN_URL}" | tr -d '\r\n'
    )"
  fi

  assert_contains "${response}" '"code":200' "backend login did not return success"
  BACKEND_TOKEN="$(printf '%s' "${response}" | extract_token)"
  [ -n "${BACKEND_TOKEN}" ] || fail "backend login did not return token"
}

assert_contains() {
  local payload="$1"
  local pattern="$2"
  local message="$3"
  printf '%s' "${payload}" | grep -qE "${pattern}" || fail "${message}"
}

assert_not_contains() {
  local payload="$1"
  local pattern="$2"
  local message="$3"
  if printf '%s' "${payload}" | grep -qE "${pattern}"; then
    fail "${message}"
  fi
}

extract_first_image_path() {
  local payload="$1"
  local image_path
  image_path="$(printf '%s' "${payload}" | sed -n 's/.*"image_url":"\([^"]*\/reid\/explain\/image\/[^"]*\)".*/\1/p' | head -n 1)"
  if [ -n "${image_path}" ]; then
    printf '%s\n' "${image_path}"
    return
  fi

  printf '%s' "${payload}" | sed -n 's/.*"imageUrl":"\([^"]*\/reid\/explain\/image\/[^"]*\)".*/\1/p' | head -n 1
}

run_single_explain_smoke() {
  local label="$1"
  log "smoke /reid/explain via backend (${label})"
  local response
  local image_path
  local headers_file
  local headers_target
  local image_file
  local image_target

  if use_windows_curl; then
    response="$(
      curl.exe --silent --show-error --max-time 180 \
        -H "Authorization: Bearer ${BACKEND_TOKEN}" \
        --form "file=@$(to_windows_path "${SAMPLE_IMAGE}")" \
        "${BACKEND_URL}/reid/explain" | tr -d '\r\n'
    )"
  else
    response="$(
      curl --silent --show-error --max-time 180 \
        -H "Authorization: Bearer ${BACKEND_TOKEN}" \
        --form "file=@${SAMPLE_IMAGE}" \
        "${BACKEND_URL}/reid/explain" | tr -d '\r\n'
    )"
  fi

  assert_contains "${response}" '"code":200' "single explain did not return AjaxResult success"
  assert_contains "${response}" '"(image_url|imageUrl)":"\/reid\/explain\/image\/' "single explain did not return backend image url"
  assert_contains "${response}" '"(top_regions|topRegions)":\[' "single explain payload missing top regions"

  image_path="$(extract_first_image_path "${response}")"
  [ -n "${image_path}" ] || fail "failed to extract explain image path from single explain response"

  headers_file="$(mktemp "${LOG_DIR}/single-explain-headers.XXXXXX")"
  image_file="$(mktemp "${LOG_DIR}/single-explain-image.XXXXXX")"
  headers_target="${headers_file}"
  image_target="${image_file}"

  if use_windows_curl; then
    headers_target="$(to_windows_path "${headers_file}")"
    image_target="$(to_windows_path "${image_file}")"
    curl.exe --silent --show-error --max-time 60 \
      -H "Authorization: Bearer ${BACKEND_TOKEN}" \
      -D "${headers_target}" \
      -o "${image_target}" \
      "${BACKEND_URL}${image_path}"
  else
    curl --silent --show-error --max-time 60 \
      -H "Authorization: Bearer ${BACKEND_TOKEN}" \
      -D "${headers_target}" \
      -o "${image_target}" \
      "${BACKEND_URL}${image_path}"
  fi

  grep -qi '^Content-Type: image/' "${headers_file}" || fail "backend explain image proxy did not return image content-type"
  [ -s "${image_file}" ] || fail "backend explain image proxy returned empty body"
  rm -f "${headers_file}" "${image_file}"
}

run_compare_smoke() {
  local label="$1"
  log "smoke /reid/explain/compare via backend (${label})"
  local response
  local image_url_count

  if use_windows_curl; then
    response="$(
      curl.exe --silent --show-error --max-time 240 \
        -H "Authorization: Bearer ${BACKEND_TOKEN}" \
        --form "left_file=@$(to_windows_path "${SAMPLE_IMAGE}")" \
        --form "right_file=@$(to_windows_path "${COMPARE_IMAGE}")" \
        "${BACKEND_URL}/reid/explain/compare" | tr -d '\r\n'
    )"
  else
    response="$(
      curl --silent --show-error --max-time 240 \
        -H "Authorization: Bearer ${BACKEND_TOKEN}" \
        --form "left_file=@${SAMPLE_IMAGE}" \
        --form "right_file=@${COMPARE_IMAGE}" \
        "${BACKEND_URL}/reid/explain/compare" | tr -d '\r\n'
    )"
  fi

  assert_contains "${response}" '"code":200' "explain compare did not return AjaxResult success"
  assert_contains "${response}" '"left":\{' "explain compare payload missing left section"
  assert_contains "${response}" '"right":\{' "explain compare payload missing right section"
  assert_contains "${response}" '"diff":\{' "explain compare payload missing diff section"
  assert_contains "${response}" '"supports_match":' "explain compare payload missing supports_match"
  assert_not_contains "${response}" 'Mock explain compare summary' "explain compare fell back to mock summary"

  image_url_count="$(printf '%s' "${response}" | grep -o '\/reid\/explain\/image\/' | wc -l | tr -d ' ')"
  [ "${image_url_count}" -ge 2 ] || fail "explain compare did not return two backend image urls"
}

prepare_variant_configs() {
  local template_path

  template_path="$(resolve_reid_config_template)"
  BASE_VARIANT_CONFIG="$(build_variant_config "base" "${template_path}" "false")"
  OAA_RERANK_OFF_CONFIG="$(build_variant_config "oaa" "${template_path}" "false")"
  OAA_RERANK_ON_CONFIG="$(build_variant_config "oaa" "${template_path}" "true")"
}

run_variant_smoke() {
  local label="$1"
  local config_path="$2"

  switch_reid_variant "${label}" "${config_path}"
  login_backend
  run_single_explain_smoke "${label}"
  run_compare_smoke "${label}"
  log "${label} path passed"
}

main() {
  if ! command -v curl >/dev/null 2>&1 && ! command -v curl.exe >/dev/null 2>&1; then
    fail "missing command: curl"
  fi
  require_file "${SAMPLE_IMAGE}"
  require_file "${COMPARE_IMAGE}"
  require_file "${WORKSPACE_ROOT}/scripts/reid.sh"
  require_file "${WORKSPACE_ROOT}/scripts/backend.sh"
  require_file "${REID_VARIANT_MANIFEST}"

  run_contract_tests
  ensure_reid_service
  ensure_backend_service
  prepare_variant_configs
  run_variant_smoke "base" "${BASE_VARIANT_CONFIG}"
  run_variant_smoke "oaa + rerank.enabled=false" "${OAA_RERANK_OFF_CONFIG}"
  run_variant_smoke "oaa + rerank.enabled=true" "${OAA_RERANK_ON_CONFIG}"
  log "reid Java mainchain smoke completed (base + oaa rerank off/on)"
}

main "$@"
