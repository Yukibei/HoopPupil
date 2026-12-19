#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/lib/dispatch.sh"
ballshow_reexec_in_git_bash_if_needed "$SCRIPT_DIR/backend.sh" "$@"

usage() {
    echo "Usage: bash scripts/backend.sh <start|restart|stop|migrate|mvn|publish-admin-jar|check-prod-health|inspect-prod-server|hotfix-prod-reid-nba-schedule|clear-chat-recent-cache|inspect-chat-contacts|inspect-chat-cache|probe-chat-api-token|test-clip-task|test-pose-video|test-rtc-token> [args...]"
}

subcommand="${1:-}"
if [ -z "$subcommand" ]; then
    usage
    exit 1
fi
shift || true

case "$subcommand" in
    start) ballshow_run_script "$SCRIPT_DIR/backend/start.sh" "$@" ;;
    restart) ballshow_run_script "$SCRIPT_DIR/backend/start.sh" --restart ;;
    stop) ballshow_run_script "$SCRIPT_DIR/backend/stop.sh" "$@" ;;
    migrate) ballshow_run_script "$SCRIPT_DIR/backend/migrate-local.sh" "$@" ;;
    mvn) ballshow_run_script "$SCRIPT_DIR/backend/mvn.sh" "$@" ;;
    publish-admin-jar) ballshow_run_script "$SCRIPT_DIR/backend/publish-admin-jar.sh" "$@" ;;
    check-prod-health) ballshow_run_script "$SCRIPT_DIR/backend/check-prod-health.sh" "$@" ;;
    inspect-prod-server) ballshow_run_script "$SCRIPT_DIR/backend/inspect-prod-server.sh" "$@" ;;
    hotfix-prod-reid-nba-schedule) ballshow_run_script "$SCRIPT_DIR/backend/hotfix-prod-reid-nba-schedule.sh" "$@" ;;
    clear-chat-recent-cache) ballshow_run_script "$SCRIPT_DIR/backend/clear-chat-recent-cache.sh" "$@" ;;
    inspect-chat-contacts) ballshow_run_script "$SCRIPT_DIR/backend/inspect-chat-contacts.sh" "$@" ;;
    inspect-chat-cache) ballshow_run_script "$SCRIPT_DIR/backend/inspect-chat-cache.sh" "$@" ;;
    probe-chat-api-token) ballshow_run_script "$SCRIPT_DIR/backend/probe-chat-api-token.sh" "$@" ;;
    test-clip-task) ballshow_run_script "$SCRIPT_DIR/backend/test-clip-task.sh" "$@" ;;
    test-pose-video) ballshow_run_script "$SCRIPT_DIR/backend/test-pose-video.sh" "$@" ;;
    test-rtc-token) ballshow_run_script "$SCRIPT_DIR/backend/test-rtc-token.sh" "$@" ;;
    *)
        usage
        exit 1
        ;;
esac
