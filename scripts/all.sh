#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/lib/dispatch.sh"
ballshow_reexec_in_git_bash_if_needed "$SCRIPT_DIR/all.sh" "$@"

usage() {
    echo "用法: bash scripts/all.sh <start|stop|restart|status>"
}

subcommand="${1:-}"
if [ -z "$subcommand" ]; then
    usage
    exit 1
fi
shift || true

case "$subcommand" in
    start) ballshow_run_script "$SCRIPT_DIR/stack/start.sh" "$@" ;;
    stop) ballshow_run_script "$SCRIPT_DIR/stack/stop.sh" "$@" ;;
    restart)
        ballshow_run_script "$SCRIPT_DIR/stack/stop.sh" "$@"
        ballshow_run_script "$SCRIPT_DIR/stack/start.sh" "$@"
        ;;
    status) ballshow_run_script "$SCRIPT_DIR/stack/status.sh" "$@" ;;
    *)
        usage
        exit 1
        ;;
esac
