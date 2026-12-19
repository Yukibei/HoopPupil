#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
source "$SCRIPT_DIR/common.sh"
cd "$PROJECT_ROOT"

usage() {
    cat <<'EOF'
Usage:
  bash scripts/analysis/run_demo.sh --video <path> [--output <path>] [--cache-dir <dir>] [extra args]
  bash scripts/analysis/run_demo.sh <video> [output] [cache-dir] [extra args]

Examples:
  bash scripts/analysis/run_demo.sh output/sample1.mp4
  bash scripts/analysis/run_demo.sh --video output/sample1.mp4 --output output/analysis_demo.mp4 --cache-dir output/cache --skip-detect --no-skeleton
EOF
}

VIDEO=""
OUTPUT="output/analysis_demo.mp4"
CACHE_DIR="output/cache"
EXTRA_ARGS=()

while [[ $# -gt 0 ]]; do
    case "$1" in
        -h|--help)
            usage
            exit 0
            ;;
        --video)
            VIDEO="${2:?missing value for --video}"
            shift 2
            ;;
        --output)
            OUTPUT="${2:?missing value for --output}"
            shift 2
            ;;
        --cache-dir)
            CACHE_DIR="${2:?missing value for --cache-dir}"
            shift 2
            ;;
        --)
            shift
            EXTRA_ARGS+=("$@")
            break
            ;;
        --*)
            EXTRA_ARGS+=("$1")
            shift
            ;;
        *)
            if [[ -z "$VIDEO" ]]; then
                VIDEO="$1"
            elif [[ "$OUTPUT" == "output/analysis_demo.mp4" ]]; then
                OUTPUT="$1"
            elif [[ "$CACHE_DIR" == "output/cache" ]]; then
                CACHE_DIR="$1"
            else
                EXTRA_ARGS+=("$1")
            fi
            shift
            ;;
    esac
done

if [[ -z "$VIDEO" ]]; then
    usage >&2
    exit 1
fi

echo "=== Analysis Demo Run ==="
echo "VIDEO=$VIDEO"
echo "OUTPUT=$OUTPUT"
echo "CACHE_DIR=$CACHE_DIR"
if [[ ${#EXTRA_ARGS[@]} -gt 0 ]]; then
    echo "EXTRA_ARGS=${EXTRA_ARGS[*]}"
fi

analysis_run_python "$PROJECT_ROOT" -m app.demo.analysis.cli \
  --video "$VIDEO" \
  --output "$OUTPUT" \
  --cache-dir "$CACHE_DIR" \
  "${EXTRA_ARGS[@]}"
