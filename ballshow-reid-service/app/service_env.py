from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

SERVICE_ROOT = Path(__file__).resolve().parents[1]


def load_service_env(service_root: Path | None = None) -> list[Path]:
    root = service_root or SERVICE_ROOT
    loaded: list[Path] = []

    default_env = root / '.env'
    local_env = root / '.env.local'
    override_env = _resolve_override_env(root)

    if default_env.exists():
        load_dotenv(default_env, override=False)
        loaded.append(default_env)

    if local_env.exists():
        load_dotenv(local_env, override=True)
        loaded.append(local_env)

    if override_env is not None and override_env.exists():
        load_dotenv(override_env, override=True)
        loaded.append(override_env)

    return loaded


def _resolve_override_env(service_root: Path) -> Path | None:
    raw_path = os.getenv('BALLSHOW_ENV_FILE')
    if not raw_path:
        return None

    candidate = Path(raw_path).expanduser()
    if not candidate.is_absolute():
        candidate = service_root / candidate
    return candidate