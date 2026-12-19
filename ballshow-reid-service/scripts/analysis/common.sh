#!/usr/bin/env bash

set -euo pipefail

analysis_find_uv_bin() {
    command -v uv || command -v uv.exe || true
}

analysis_convert_path_for_uv() {
    local path_value="$1"
    local uv_bin="$2"

    if [[ "$uv_bin" != *.exe ]]; then
        printf '%s\n' "$path_value"
        return
    fi

    if command -v wslpath >/dev/null 2>&1 && [[ "$path_value" == /mnt/* ]]; then
        wslpath -w "$path_value"
        return
    fi

    printf '%s\n' "$path_value"
}

analysis_require_python() {
    local project_root="$1"

    if [ -x "$project_root/.venv/Scripts/python.exe" ]; then
        printf '%s\n' "$project_root/.venv/Scripts/python.exe"
        return
    fi

    if [ -x "$project_root/.venv/bin/python" ]; then
        printf '%s\n' "$project_root/.venv/bin/python"
        return
    fi

    echo "[ERROR] No Python executable found under $project_root/.venv." >&2
    exit 1
}

analysis_run_python() {
    local project_root="$1"
    shift || true

    local uv_bin
    uv_bin="$(analysis_find_uv_bin)"
    if [ -z "$uv_bin" ]; then
        echo "[ERROR] uv is not installed or not in PATH." >&2
        exit 1
    fi

    local python_bin
    python_bin="$(analysis_require_python "$project_root")"

    (
        cd "$project_root"
        export PYTHONUTF8=1
        export PYTHONIOENCODING=utf-8
        export LANG=C.UTF-8
        export LC_ALL=C.UTF-8
        "$uv_bin" run --python "$(analysis_convert_path_for_uv "$python_bin" "$uv_bin")" python "$@"
    )
}
