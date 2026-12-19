#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/lib/dispatch.sh"
ballshow_reexec_in_git_bash_if_needed "$SCRIPT_DIR/frontend.sh" "$@"

usage() {
    echo "用法: bash scripts/frontend.sh <start|stop|build|test>"
}

subcommand="${1:-}"
if [ -z "$subcommand" ]; then
    usage
    exit 1
fi
shift || true

case "$subcommand" in
    start) ballshow_run_script "$SCRIPT_DIR/frontend/start.sh" "$@" ;;
    stop) ballshow_run_script "$SCRIPT_DIR/frontend/stop.sh" "$@" ;;
    build) ballshow_run_script "$SCRIPT_DIR/frontend/build.sh" "$@" ;;
    test) ballshow_run_script "$SCRIPT_DIR/frontend/test.sh" "$@" ;;
    *)
        usage
        exit 1
        ;;
esac
