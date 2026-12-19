#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

export BALLSHOW_APP_CUSTOM_BASE=true

bash "${ROOT_DIR}/scripts/build-app-android-cloud.sh"
