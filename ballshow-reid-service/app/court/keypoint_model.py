from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Literal

KEYPOINT_MODEL_ENV = "COURT_KEYPOINT_MODEL_PATH"
DEFAULT_KEYPOINT_MODEL_RELATIVE = Path("output") / "court_keypoints" / "train" / "weights" / "best.pt"

KeypointModelSource = Literal["env", "default", "latest_best"]


@dataclass(frozen=True)
class KeypointModelResolution:
    path: Path | None
    source: KeypointModelSource | None
    message: str = ""
    candidates: tuple[Path, ...] = ()


def resolve_keypoint_model_path(
    service_root: Path,
    env_value: str = "",
    default_relative_path: Path = DEFAULT_KEYPOINT_MODEL_RELATIVE,
    allow_latest_best: bool = False,
) -> KeypointModelResolution:
    raw_env = env_value.strip()
    if raw_env:
        candidate = Path(raw_env).expanduser()
        if not candidate.is_absolute():
            candidate = (service_root / candidate).resolve()
        if candidate.exists():
            return KeypointModelResolution(path=candidate, source="env")
        return KeypointModelResolution(
            path=None,
            source=None,
            message=f"Keypoint model not found: {candidate}",
        )

    default_path = (service_root / default_relative_path).resolve()
    if default_path.exists():
        return KeypointModelResolution(path=default_path, source="default")

    search_root = service_root / "output" / "court_keypoints"
    candidates = tuple(sorted(path.resolve() for path in search_root.rglob("best.pt") if path.parent.name == "weights"))
    if allow_latest_best and candidates:
        latest = max(candidates, key=lambda path: path.stat().st_mtime)
        return KeypointModelResolution(
            path=latest,
            source="latest_best",
            candidates=candidates,
        )

    return KeypointModelResolution(
        path=None,
        source=None,
        message=(
            f"Keypoint model unavailable. Train one to {default_path} or set {KEYPOINT_MODEL_ENV}."
        ),
    )
