#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/lib/dispatch.sh"
ballshow_reexec_in_git_bash_if_needed "$SCRIPT_DIR/reid.sh" "$@"

usage() {
    echo "用法: bash scripts/reid.sh <start|stop|inspect-news-sources|check-pose-runtime|test-clip-scoring|test-clip-features|test-news-summary|test-nba-schedule|test-nba-boxscore|test-pose-confidence|test-pose-fusion|test-pose-performance|test-pose-video|test-training-backend|test-training-ws-video|test-court-analyze-video|inspect-training-detector|trace-training-shot-video|extract-video-clip>"
}

subcommand="${1:-}"
if [ -z "$subcommand" ]; then
    usage
    exit 1
fi
shift || true

case "$subcommand" in
    start) ballshow_run_script "$SCRIPT_DIR/reid/start.sh" "$@" ;;
    stop) ballshow_run_script "$SCRIPT_DIR/reid/stop.sh" "$@" ;;
    inspect-news-sources) ballshow_run_script "$SCRIPT_DIR/reid/inspect-news-sources.sh" "$@" ;;
    check-pose-runtime) ballshow_run_script "$SCRIPT_DIR/reid/check-pose-runtime.sh" "$@" ;;
    test-pose-confidence) ballshow_run_script "$SCRIPT_DIR/reid/test-pose-confidence.sh" "$@" ;;
    test-clip-scoring) ballshow_run_script "$SCRIPT_DIR/reid/test-clip-scoring.sh" "$@" ;;
    test-clip-features) ballshow_run_script "$SCRIPT_DIR/reid/test-clip-features.sh" "$@" ;;
    test-news-summary) ballshow_run_script "$SCRIPT_DIR/reid/test-news-summary.sh" "$@" ;;
    test-nba-schedule) ballshow_run_script "$SCRIPT_DIR/reid/test-nba-schedule.sh" "$@" ;;
    test-nba-boxscore) ballshow_run_script "$SCRIPT_DIR/reid/test-nba-boxscore.sh" "$@" ;;
    test-pose-fusion) ballshow_run_script "$SCRIPT_DIR/reid/test-pose-fusion.sh" "$@" ;;
    test-pose-performance) ballshow_run_script "$SCRIPT_DIR/reid/test-pose-performance.sh" "$@" ;;
    test-pose-video) ballshow_run_script "$SCRIPT_DIR/reid/test-pose-video.sh" "$@" ;;
    test-training-backend) ballshow_run_script "$SCRIPT_DIR/reid/test-training-backend.sh" "$@" ;;
    test-training-ws-video) ballshow_run_script "$SCRIPT_DIR/reid/test-training-ws-video.sh" "$@" ;;
    test-court-analyze-video) ballshow_run_script "$SCRIPT_DIR/reid/test-court-analyze-video.sh" "$@" ;;
    inspect-training-detector) ballshow_run_script "$SCRIPT_DIR/reid/inspect-training-detector.sh" "$@" ;;
    trace-training-shot-video) ballshow_run_script "$SCRIPT_DIR/reid/trace-training-shot-video.sh" "$@" ;;
    extract-video-clip) ballshow_run_script "$SCRIPT_DIR/reid/extract-video-clip.sh" "$@" ;;
    *)
        usage
        exit 1
        ;;
esac
