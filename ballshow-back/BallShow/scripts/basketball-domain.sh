#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DOMAIN_DIR="${SCRIPT_DIR}/basketball-domain"

usage() {
  echo "usage: bash ./scripts/basketball-domain.sh {refresh|seed|repair|normalize|harden|check}" >&2
}

case "${1:-}" in
  refresh)
    bash "${DOMAIN_DIR}/refresh-basketball-domain-data.sh"
    ;;
  seed)
    bash "${DOMAIN_DIR}/seed-pk-rich-data.sh"
    ;;
  repair)
    bash "${DOMAIN_DIR}/repair-basketball-data.sh"
    ;;
  normalize)
    bash "${DOMAIN_DIR}/normalize-basketball-domain-data.sh"
    ;;
  harden)
    bash "${DOMAIN_DIR}/harden-basketball-schema.sh"
    ;;
  check)
    bash "${DOMAIN_DIR}/check-basketball-schema-hardening.sh"
    ;;
  *)
    usage
    exit 1
    ;;
esac
