#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")/.."

PLUGIN_DIR="src/uni_modules/ballshow-training-camera/utssdk/app-android"
CONFIG_JSON="${PLUGIN_DIR}/config.json"
EXPECTED_GROUP="com.google.mediapipe"
EXPECTED_ARTIFACT="tasks-vision"
EXPECTED_VERSION="0.10.29"
EXPECTED_COORD="${EXPECTED_GROUP}:${EXPECTED_ARTIFACT}:${EXPECTED_VERSION}"

fail() {
  echo "[check-uts-mediapipe-deps] $*" >&2
  exit 1
}

to_posix_path() {
  local input_path="$1"

  if [[ -z "${input_path}" ]]; then
    return 1
  fi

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

to_windows_path() {
  local input_path="$1"

  if [[ "${input_path}" =~ ^[A-Za-z]:[\\/].* ]]; then
    printf '%s\n' "${input_path}" | sed 's#/#\\#g'
    return 0
  fi

  if command -v wslpath >/dev/null 2>&1; then
    wslpath -w "${input_path}"
    return 0
  fi

  if command -v cygpath >/dev/null 2>&1; then
    cygpath -w "${input_path}"
    return 0
  fi

  if [[ "${input_path}" =~ ^/mnt/([A-Za-z])/(.*)$ || "${input_path}" =~ ^/([A-Za-z])/(.*)$ ]]; then
    local drive
    local rest
    drive="$(printf '%s\n' "${BASH_REMATCH[1]}" | tr '[:lower:]' '[:upper:]')"
    rest="$(printf '%s\n' "${BASH_REMATCH[2]}" | sed 's#/#\\#g')"
    printf '%s:\\%s\n' "${drive}" "${rest}"
    return 0
  fi

  printf '%s\n' "${input_path}"
}

resolve_gradle_command() {
  local gradle_path=""
  local windows_gradle_path=""

  gradle_path="$(command -v gradle || true)"
  if [[ -n "${gradle_path}" && -x "${gradle_path}" ]]; then
    printf 'posix:%s\n' "${gradle_path}"
    return 0
  fi

  gradle_path="$(command -v gradle.bat || true)"
  if [[ -n "${gradle_path}" ]]; then
    printf 'windows:%s\n' "$(to_windows_path "${gradle_path}")"
    return 0
  fi

  if command -v cmd.exe >/dev/null 2>&1; then
    windows_gradle_path="$(cmd.exe /c "where gradle.bat" 2>/dev/null | tr -d '\r' | sed -n '1p')"
    if [[ -n "${windows_gradle_path}" ]]; then
      printf 'windows:%s\n' "${windows_gradle_path}"
      return 0
    fi
  fi

  if command -v powershell.exe >/dev/null 2>&1; then
    windows_gradle_path="$(
      powershell.exe -NoProfile -NonInteractive -Command \
        '$root = Join-Path ([Environment]::GetFolderPath("UserProfile")) ".gradle\wrapper\dists"; Get-ChildItem -LiteralPath $root -Recurse -Filter gradle.bat -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName' \
        2>/dev/null | tr -d '\r' | sed -n '1p'
    )"
    if [[ -n "${windows_gradle_path}" ]]; then
      printf 'windows:%s\n' "${windows_gradle_path}"
      return 0
    fi
  fi

  return 1
}

powershell_single_quoted_value() {
  local input_value="$1"
  printf "'%s'\n" "$(printf '%s\n' "${input_value}" | sed "s/'/''/g")"
}

write_gradle_resolver_project() {
  local resolver_dir="$1"

  mkdir -p "${resolver_dir}"

  cat > "${resolver_dir}/settings.gradle" <<'EOF'
pluginManagement {
  repositories {
    google()
    mavenCentral()
    gradlePluginPortal()
  }
}

dependencyResolutionManagement {
  repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
  repositories {
    google()
    mavenCentral()
  }
}

rootProject.name = 'ballshow-uts-mediapipe-resolver'
EOF

  cat > "${resolver_dir}/build.gradle" <<EOF
configurations {
  utsMediapipe
}

dependencies {
  utsMediapipe '${EXPECTED_COORD}'
}

tasks.register('resolveUtsMediapipeDeps') {
  doLast {
    configurations.utsMediapipe.resolve().each { file ->
      println file.absolutePath
    }
  }
}
EOF
}

warm_mediapipe_gradle_cache() {
  local resolved_gradle=""
  local gradle_kind=""
  local gradle_path=""
  local resolver_dir="${PWD}/tmp/uts-mediapipe-gradle-resolver"
  local resolver_windows_dir=""
  local ps_script=""
  local ps_script_windows=""
  local log_file="logs/uts-mediapipe-gradle-resolver.log"

  resolved_gradle="$(resolve_gradle_command || true)"
  if [[ -z "${resolved_gradle}" ]]; then
    echo "[check-uts-mediapipe-deps] 未找到 Gradle，无法自动预热 ${EXPECTED_COORD}。" >&2
    return 1
  fi

  gradle_kind="${resolved_gradle%%:*}"
  gradle_path="${resolved_gradle#*:}"

  mkdir -p logs
  write_gradle_resolver_project "${resolver_dir}"
  echo "[check-uts-mediapipe-deps] Gradle 缓存未命中，开始自动解析 ${EXPECTED_COORD}..."

  if [[ "${gradle_kind}" == "posix" ]]; then
    (
      cd "${resolver_dir}"
      "${gradle_path}" --no-daemon -q resolveUtsMediapipeDeps
    ) > "${log_file}" 2>&1
    return $?
  fi

  if ! command -v powershell.exe >/dev/null 2>&1; then
    echo "[check-uts-mediapipe-deps] 当前 shell 无法调用 Windows Gradle：${gradle_path}" >&2
    return 1
  fi

  resolver_windows_dir="$(to_windows_path "${resolver_dir}")"
  ps_script="${resolver_dir}/resolve-uts-mediapipe.ps1"
  ps_script_windows="$(to_windows_path "${ps_script}")"
  cat > "${ps_script}" <<EOF
\$ErrorActionPreference = 'Stop'
\$gradleBin = $(powershell_single_quoted_value "${gradle_path}")
\$projectDir = $(powershell_single_quoted_value "${resolver_windows_dir}")
& \$gradleBin --no-daemon -q -p \$projectDir resolveUtsMediapipeDeps
if (\$LASTEXITCODE -ne 0) {
  exit \$LASTEXITCODE
}
EOF

  powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "${ps_script_windows}" > "${log_file}" 2>&1
}

assert_required_file() {
  local file_path="$1"
  [[ -f "${file_path}" ]] || fail "缺少必要文件：${file_path}"
}

assert_no_duplicate_local_mediapipe_aar() {
  local local_aar="${PLUGIN_DIR}/libs/${EXPECTED_ARTIFACT}-${EXPECTED_VERSION}.aar"

  if [[ -f "${local_aar}" ]]; then
    fail "检测到本地 ${EXPECTED_ARTIFACT} AAR 与 config.json Maven 坐标并存，会导致云端 Gradle Duplicate class：${local_aar}"
  fi
}

read_declared_dependencies() {
  sed -n '/"dependencies"[[:space:]]*:/,/\]/p' "${CONFIG_JSON}" |
    grep -Eo '"[^"]+:[^"]+:[^"]+"' |
    tr -d '"'
}

list_mediapipe_imports() {
  local rg_bin=""
  rg_bin="$(command -v rg || true)"

  if [[ -n "${rg_bin}" && -x "${rg_bin}" ]]; then
    rg -n "import .*'com\\.google\\.mediapipe\\." "${PLUGIN_DIR}" -g '*.uts' || true
    return 0
  fi

  grep -RIn "import .*'com\.google\.mediapipe\." "${PLUGIN_DIR}" --include='*.uts' || true
}

assert_mediapipe_artifact_cached() {
  local cache_suffix=".gradle/caches/modules-2/files-2.1/${EXPECTED_GROUP}/${EXPECTED_ARTIFACT}/${EXPECTED_VERSION}"
  local candidates=()
  local candidate=""
  local posix_userprofile=""
  local windows_userprofile=""

  candidates+=("${HOME}/${cache_suffix}")

  if [[ -n "${USERPROFILE:-}" ]]; then
    posix_userprofile="$(to_posix_path "${USERPROFILE}" || true)"
    [[ -n "${posix_userprofile}" ]] && candidates+=("${posix_userprofile}/${cache_suffix}")
  fi

  if command -v powershell.exe >/dev/null 2>&1; then
    windows_userprofile="$(
      powershell.exe -NoProfile -NonInteractive -Command "[Environment]::GetFolderPath('UserProfile')" 2>/dev/null |
        tr -d '\r' |
        sed -n '1p'
    )"
    if [[ -n "${windows_userprofile}" ]]; then
      posix_userprofile="$(to_posix_path "${windows_userprofile}" || true)"
      [[ -n "${posix_userprofile}" ]] && candidates+=("${posix_userprofile}/${cache_suffix}")
    fi
  fi

  if [[ -n "${GRADLE_USER_HOME:-}" ]]; then
    candidates+=("$(to_posix_path "${GRADLE_USER_HOME}")/caches/modules-2/files-2.1/${EXPECTED_GROUP}/${EXPECTED_ARTIFACT}/${EXPECTED_VERSION}")
  fi

  for candidate in "${candidates[@]}"; do
    if [[ -d "${candidate}" ]] && find "${candidate}" -type f \( -name '*.aar' -o -name '*.jar' -o -name '*.pom' \) | grep -q .; then
      echo "[check-uts-mediapipe-deps] MediaPipe Maven 缓存命中：${candidate}"
      return 0
    fi
  done

  if warm_mediapipe_gradle_cache; then
    for candidate in "${candidates[@]}"; do
      if [[ -d "${candidate}" ]] && find "${candidate}" -type f \( -name '*.aar' -o -name '*.jar' -o -name '*.pom' \) | grep -q .; then
        echo "[check-uts-mediapipe-deps] MediaPipe Maven 缓存命中：${candidate}"
        return 0
      fi
    done
  else
    echo "[check-uts-mediapipe-deps] Gradle 自动解析失败，日志：logs/uts-mediapipe-gradle-resolver.log" >&2
  fi

  {
    echo "未在本机 Gradle 缓存中找到 ${EXPECTED_COORD}。"
    echo "已检查："
    for candidate in "${candidates[@]}"; do
      echo "- ${candidate}"
    done
    echo "这会让 UTS 编译 classpath 缺少 com.google.mediapipe.*，必须先让 HBuilderX/Gradle 成功解析该 Maven 坐标。"
  } >&2
  exit 1
}

assert_required_file "${CONFIG_JSON}"

echo "[check-uts-mediapipe-deps] 检查 UTS MediaPipe import..."
MEDIAPIPE_IMPORTS="$(list_mediapipe_imports)"
if [[ -z "${MEDIAPIPE_IMPORTS}" ]]; then
  fail "${PLUGIN_DIR} 下未发现 com.google.mediapipe.* import，预检目标失效。"
fi
printf '%s\n' "${MEDIAPIPE_IMPORTS}"

echo "[check-uts-mediapipe-deps] 检查 config.json Maven 依赖声明..."
DECLARED_DEPS="$(read_declared_dependencies)"
if ! printf '%s\n' "${DECLARED_DEPS}" | grep -Fxq "${EXPECTED_COORD}"; then
  {
    echo "config.json 未声明必须的 Maven 坐标：${EXPECTED_COORD}"
    echo "当前 dependencies："
    printf '%s\n' "${DECLARED_DEPS}"
  } >&2
  exit 1
fi
echo "[check-uts-mediapipe-deps] Maven 坐标声明存在：${EXPECTED_COORD}"

echo "[check-uts-mediapipe-deps] 检查本地 AAR 重复依赖..."
assert_no_duplicate_local_mediapipe_aar

echo "[check-uts-mediapipe-deps] 检查本机 Gradle/Maven 缓存可解析性..."
assert_mediapipe_artifact_cached

echo "[check-uts-mediapipe-deps] UTS MediaPipe 依赖预检通过。"
