#!/usr/bin/env bash

set -euo pipefail

source "$(dirname "${BASH_SOURCE[0]}")/hash.sh"

BALLSHOW_REID_PYTHON_VERSION="3.12"

ballshow_find_uv_bin() {
    command -v uv || command -v uv.exe || true
}

ballshow_require_uv() {
    local uv_bin
    uv_bin="$(ballshow_find_uv_bin)"
    if [ -z "$uv_bin" ]; then
        echo "[ERROR] uv is not installed or not available in PATH." >&2
        exit 1
    fi
    printf '%s\n' "$uv_bin"
}

ballshow_append_wslenv() {
    local variable_name="$1"

    case ":${WSLENV:-}:" in
        *":${variable_name}:"*|*":${variable_name}/"*) ;;
        *) WSLENV="${WSLENV:+$WSLENV:}${variable_name}" ;;
    esac
}

ballshow_configure_uv_environment() {
    UV_HTTP_TIMEOUT="${UV_HTTP_TIMEOUT:-300}"
    UV_HTTP_RETRIES="${UV_HTTP_RETRIES:-10}"
    export UV_HTTP_TIMEOUT UV_HTTP_RETRIES

    if ballshow_is_wsl && [[ "${BALLSHOW_REID_UV_BIN:-}" == *.exe ]]; then
        ballshow_append_wslenv UV_HTTP_TIMEOUT
        ballshow_append_wslenv UV_HTTP_RETRIES
        export WSLENV
    fi
}

ballshow_run_uv() {
    ballshow_configure_uv_environment
    "$BALLSHOW_REID_UV_BIN" "$@"
}

ballshow_is_wsl() {
    grep -qi microsoft /proc/version 2>/dev/null
}

ballshow_to_uv_path() {
    local target_path="$1"
    if ballshow_is_wsl && [[ "${BALLSHOW_REID_UV_BIN:-}" == *.exe ]]; then
        wslpath -w "$target_path"
        return
    fi
    printf '%s\n' "$target_path"
}

ballshow_to_shell_path() {
    local target_path="$1"
    if ballshow_is_wsl && [[ "$target_path" == [A-Za-z]:\\* ]]; then
        wslpath "$target_path"
        return
    fi
    printf '%s\n' "$target_path"
}

ballshow_to_python_path() {
    local target_path="$1"
    if ballshow_is_wsl && [[ "${BALLSHOW_REID_PYTHON:-}" == *.exe ]]; then
        wslpath -w "$target_path"
        return
    fi
    printf '%s\n' "$target_path"
}

ballshow_resolve_reid_python() {
    local service_dir="$1"

    if [ -f "$service_dir/.venv/Scripts/python.exe" ]; then
        printf '%s\n' "$service_dir/.venv/Scripts/python.exe"
        return
    fi

    if [ -x "$service_dir/.venv/bin/python" ]; then
        printf '%s\n' "$service_dir/.venv/bin/python"
        return
    fi

    echo "[ERROR] Python executable was not found under $service_dir/.venv." >&2
    exit 1
}

ballshow_prepare_reid_uv_env() {
    local service_dir="$1"
    local uv_bin
    local venv_dir
    local python_bin

    uv_bin="$(ballshow_require_uv)"
    venv_dir="$service_dir/.venv"

    BALLSHOW_REID_UV_BIN="$uv_bin"
    if [ ! -d "$venv_dir" ]; then
        echo "[INFO] Creating Python virtual environment with uv..."
        ballshow_run_uv venv --python "$BALLSHOW_REID_PYTHON_VERSION" "$(ballshow_to_uv_path "$venv_dir")"
    fi

    python_bin="$(ballshow_resolve_reid_python "$service_dir")"
    BALLSHOW_REID_PYTHON="$python_bin"
}

ballshow_reset_reid_venv() {
    local service_dir="$1"
    local venv_dir
    local python_bin
    local windows_venv_dir

    venv_dir="$service_dir/.venv"
    case "$venv_dir" in
        "$service_dir"/.venv) ;;
        *)
            echo "[ERROR] Refusing to remove unexpected venv path: $venv_dir" >&2
            exit 1
            ;;
    esac

    if [ -d "$venv_dir" ]; then
        echo "[WARN] Rebuilding broken Python virtual environment..."
        rm -rf "$venv_dir" || true
    fi

    if [ -d "$venv_dir" ] && ballshow_is_wsl; then
        windows_venv_dir="$(wslpath -w "$venv_dir")"
        powershell.exe -NoProfile -Command "if (Test-Path -LiteralPath '$windows_venv_dir') { Remove-Item -LiteralPath '$windows_venv_dir' -Recurse -Force }" >/dev/null
    fi

    if [ -d "$venv_dir" ]; then
        echo "[ERROR] Failed to remove broken virtual environment: $venv_dir" >&2
        exit 1
    fi

    ballshow_run_uv venv --python "$BALLSHOW_REID_PYTHON_VERSION" "$(ballshow_to_uv_path "$venv_dir")"
    python_bin="$(ballshow_resolve_reid_python "$service_dir")"
    BALLSHOW_REID_PYTHON="$python_bin"
}

ballshow_requirements_need_torch_cuda_index() {
    local requirements_path="$1"
    requirements_path="$(ballshow_to_shell_path "$requirements_path")"
    grep -Eq '^(torch|torchvision)==.+\+cu[0-9]+' "$requirements_path"
}

ballshow_install_reid_requirements() {
    local service_dir="$1"
    local python_bin="$2"
    local requirements_path="$3"
    local -a install_args

    install_args=(pip install --python "$python_bin" --index-strategy unsafe-best-match -r "$requirements_path")
    if ballshow_requirements_need_torch_cuda_index "$requirements_path"; then
        install_args+=(--extra-index-url "https://download.pytorch.org/whl/cu128")
    fi

    echo "[INFO] Installing Python requirements with uv..."
    if ballshow_run_uv "${install_args[@]}"; then
        return 0
    fi

    echo "[WARN] Dependency installation failed; retrying with a fresh .venv..."
    ballshow_reset_reid_venv "$service_dir"
    python_bin="$(ballshow_to_uv_path "$BALLSHOW_REID_PYTHON")"
    install_args=(pip install --python "$python_bin" --index-strategy unsafe-best-match -r "$requirements_path")
    if ballshow_requirements_need_torch_cuda_index "$requirements_path"; then
        install_args+=(--extra-index-url "https://download.pytorch.org/whl/cu128")
    fi
    ballshow_run_uv "${install_args[@]}"
}

ballshow_ensure_reid_requirements() {
    local service_dir="$1"
    local probe_module="${2:-fastapi}"
    local python_bin
    local requirements_path
    local runtime_check_script
    local requirements_hash
    local stamp_file
    local installed_hash=""
    local needs_sync=0

    ballshow_prepare_reid_uv_env "$service_dir"
    python_bin="$BALLSHOW_REID_PYTHON"
    requirements_path="$(ballshow_to_uv_path "$service_dir/requirements.txt")"
    runtime_check_script="$service_dir/tools/check_reid_runtime.py"
    requirements_hash="$(ballshow_hash_file "$service_dir/requirements.txt")"
    stamp_file="$service_dir/.venv/.ballshow-requirements.sha256"

    if ! "$python_bin" -c "import ${probe_module}" >/dev/null 2>&1; then
        needs_sync=1
    fi

    if [ -f "$stamp_file" ]; then
        installed_hash="$(tr -d '\r\n' < "$stamp_file")"
    fi

    if [ -z "$requirements_hash" ] || [ "$requirements_hash" != "$installed_hash" ]; then
        needs_sync=1
    fi

    if [ "$needs_sync" -eq 0 ] && [ -f "$service_dir/tools/check_reid_runtime.py" ]; then
        if ! "$python_bin" "$(ballshow_to_python_path "$runtime_check_script")" requirements >/dev/null 2>&1; then
            needs_sync=1
        fi
    fi

    if [ "$needs_sync" -eq 1 ]; then
        ballshow_install_reid_requirements "$service_dir" "$python_bin" "$requirements_path"
        if [ -f "$service_dir/tools/check_reid_runtime.py" ]; then
            "$python_bin" "$(ballshow_to_python_path "$runtime_check_script")" requirements >/dev/null
        fi
        requirements_hash="$(ballshow_hash_file "$service_dir/requirements.txt")"
        if [ -n "$requirements_hash" ]; then
            printf '%s\n' "$requirements_hash" > "$stamp_file"
        fi
    fi
}

ballshow_run_reid_module() {
    local service_dir="$1"
    local module_name="$2"
    local python_bin
    shift 2 || true

    ballshow_prepare_reid_uv_env "$service_dir"
    python_bin="$BALLSHOW_REID_PYTHON"
    (
        cd "$service_dir"
        "$python_bin" -m "$module_name" "$@"
    )
}

ballshow_run_reid_script() {
    local service_dir="$1"
    local script_path="$2"
    local python_bin
    shift 2 || true

    ballshow_prepare_reid_uv_env "$service_dir"
    python_bin="$BALLSHOW_REID_PYTHON"
    (
        cd "$service_dir"
        "$python_bin" "$(ballshow_to_python_path "$service_dir/$script_path")" "$@"
    )
}
