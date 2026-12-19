#!/usr/bin/env bash

set -euo pipefail

source "$(dirname "${BASH_SOURCE[0]}")/hash.sh"

ballshow_is_wsl() {
    grep -qi microsoft /proc/version 2>/dev/null
}

# 以 package-lock.json 哈希判定依赖是否过期：仅检查 node_modules 是否存在，会让拉取新依赖后的启动跑在旧包上。
ballshow_sync_node_modules() {
    local project_dir="$1"
    local log_file="$2"
    local stamp_file="$project_dir/node_modules/.ballshow-lock.sha256"
    local lock_hash
    local installed_hash=""

    lock_hash="$(ballshow_hash_file "$project_dir/package-lock.json")"
    if [ -f "$stamp_file" ]; then
        installed_hash="$(tr -d '\r\n' < "$stamp_file")"
    fi
    if [ -n "$lock_hash" ] && [ "$lock_hash" = "$installed_hash" ]; then
        return 0
    fi

    echo "[INFO] Dependencies changed or missing. Running npm install in $project_dir ..."
    if ballshow_is_wsl; then
        cmd.exe /c "cd /d $(wslpath -w "$project_dir") && npm install" >> "$log_file" 2>&1
    else
        (cd "$project_dir" && npm install) >> "$log_file" 2>&1
    fi
    ballshow_hash_file "$project_dir/package-lock.json" > "$stamp_file"
}

ballshow_require_node() {
    if command -v node >/dev/null 2>&1; then
        return 0
    fi

    if ballshow_is_wsl && cmd.exe /c "node -v" >/dev/null 2>&1; then
        return 0
    fi

    echo "[ERROR] Node.js is required. Please install Node.js 18+." >&2
    exit 1
}

ballshow_run_node_cli() {
    local project_dir="$1"
    local cli_rel_path="$2"
    shift 2 || true
    local cli_name
    cli_name="$(basename "$cli_rel_path")"
    local cli_abs_path="$project_dir/$cli_rel_path"

    if [ ! -e "$cli_abs_path" ] && [ ! -e "$cli_abs_path.cmd" ]; then
        if command -v pnpm >/dev/null 2>&1 && [ -f "$project_dir/pnpm-lock.yaml" ]; then
            (
                cd "$project_dir"
                pnpm exec "$cli_name" "$@"
            )
            return $?
        fi

        if command -v npm >/dev/null 2>&1 && [ -f "$project_dir/package-lock.json" ]; then
            (
                cd "$project_dir"
                npm exec -- "$cli_name" "$@"
            )
            return $?
        fi
    fi

    if ballshow_is_wsl; then
        local project_dir_win
        local cli_cmd_rel
        local cmd_str

        project_dir_win="$(wslpath -w "$project_dir")"
        cli_cmd_rel="${cli_rel_path//\//\\}.cmd"
        cmd_str="cd /d $project_dir_win && call $cli_cmd_rel"
        for arg in "$@"; do
            cmd_str="$cmd_str $arg"
        done
        cmd.exe /c "$cmd_str"
        return $?
    fi

    "$project_dir/$cli_rel_path" "$@"
}

ballshow_run_node_script() {
    local project_dir="$1"
    local script_path="$2"
    shift 2 || true

    if ballshow_is_wsl; then
        local project_dir_win
        local script_win
        local cmd_str

        project_dir_win="$(wslpath -w "$project_dir")"
        script_win="$(wslpath -w "$script_path")"
        cmd_str="cd /d $project_dir_win && node $script_win"
        for arg in "$@"; do
            if [[ "$arg" = /* ]]; then
                arg="$(wslpath -w "$arg")"
            fi
            cmd_str="$cmd_str $arg"
        done
        cmd.exe /c "$cmd_str"
        return $?
    fi

    node "$script_path" "$@"
}
