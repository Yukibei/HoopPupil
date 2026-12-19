#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/lib/dispatch.sh"
ballshow_reexec_in_git_bash_if_needed "$SCRIPT_DIR/mobile.sh" "$@"

usage() {
    echo "用法: bash scripts/mobile.sh <start|stop|build-h5|build-app-artifacts|build-app-android|build-app-android-repack|install-app-safe-pack|patch-app-safe-pack|build-wechat|type-check|test-ai-live-training-shell|test-mobile-agent-protocol|capture-startup-log>"
}

subcommand="${1:-}"
if [ -z "$subcommand" ]; then
    usage
    exit 1
fi
shift || true

case "$subcommand" in
    start) ballshow_run_script "$SCRIPT_DIR/mobile/start.sh" "$@" ;;
    stop) ballshow_run_script "$SCRIPT_DIR/mobile/stop.sh" "$@" ;;
    build-h5) ballshow_run_script "$SCRIPT_DIR/mobile/build-h5.sh" "$@" ;;
    build-app-artifacts) bash "$SCRIPT_DIR/../ballshow-mobile/scripts/mobile.sh" build-app-artifacts "$@" ;;
    build-app-android) bash "$SCRIPT_DIR/../ballshow-mobile/scripts/mobile.sh" build-app-android "$@" ;;
    build-app-android-repack) bash "$SCRIPT_DIR/../ballshow-mobile/scripts/mobile.sh" build-app-android-repack "$@" ;;
    install-app-safe-pack) bash "$SCRIPT_DIR/../ballshow-mobile/scripts/mobile.sh" install-app-safe-pack "$@" ;;
    patch-app-safe-pack) bash "$SCRIPT_DIR/../ballshow-mobile/scripts/mobile.sh" patch-app-safe-pack "$@" ;;
    build-wechat) ballshow_run_script "$SCRIPT_DIR/mobile/build-wechat.sh" "$@" ;;
    type-check) ballshow_run_script "$SCRIPT_DIR/mobile/type-check.sh" "$@" ;;
    test-ai-live-training-shell) bash "$SCRIPT_DIR/../ballshow-mobile/scripts/mobile.sh" test-ai-live-training-shell "$@" ;;
    test-mobile-agent-protocol) ballshow_run_script "$SCRIPT_DIR/mobile/test-mobile-agent-protocol.sh" "$@" ;;
    capture-startup-log) ballshow_run_script "$SCRIPT_DIR/mobile/capture-startup-log.sh" "$@" ;;
    *)
        usage
        exit 1
        ;;
esac
