#!/usr/bin/env bash

set -euo pipefail

ballshow_reexec_in_git_bash_if_needed() {
    local script_path="$1"
    shift || true

    if [ "${BALLSHOW_HOST_SHELL_READY:-0}" = "1" ]; then
        return
    fi

    if [ -n "${WSL_DISTRO_NAME:-}" ] || grep -qi microsoft /proc/version 2>/dev/null; then
        local candidates=(
            "/mnt/d/Program Files/Git/bin/bash.exe"
            "/mnt/c/Program Files/Git/bin/bash.exe"
        )

        local bash_bin
        for bash_bin in "${candidates[@]}"; do
            if [ -x "$bash_bin" ]; then
                local script_win_path
                script_win_path="$(wslpath -w "$script_path")"
                BALLSHOW_HOST_SHELL_READY=1 "$bash_bin" "$script_win_path" "$@"
                exit $?
            fi
        done
    fi
}

ballshow_run_script() {
    local target_script="$1"
    shift || true
    bash "$target_script" "$@"
}
