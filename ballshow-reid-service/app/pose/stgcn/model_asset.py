from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Literal

STGCN_MODEL_ENV = "POSE_STGCN_MODEL_PATH"
DEFAULT_STGCN_MODEL_CANDIDATES = (
    Path("models") / "stgcn" / "st_gcn.ntu-xsub.pt",
    Path("models") / "stgcn" / "ntu_xsub.pth",
    Path("models") / "stgcn" / "ntu-xsub.pth",
)

StgcnModelSource = Literal["env", "default"]


@dataclass(frozen=True)
class StgcnModelResolution:
    path: Path | None
    source: StgcnModelSource | None
    message: str = ""
    candidates: tuple[Path, ...] = ()


def resolve_stgcn_model_path(
    service_root: Path,
    env_value: str = "",
    candidate_paths: tuple[Path, ...] = DEFAULT_STGCN_MODEL_CANDIDATES,
) -> StgcnModelResolution:
    raw_env = env_value.strip()
    if raw_env:
        candidate = Path(raw_env).expanduser()
        if not candidate.is_absolute():
            candidate = (service_root / candidate).resolve()
        if candidate.exists():
            return StgcnModelResolution(path=candidate, source="env")
        return StgcnModelResolution(
            path=None,
            source=None,
            message=f"ST-GCN model not found: {candidate}",
        )

    resolved_candidates = tuple((service_root / path).resolve() for path in candidate_paths)
    for candidate in resolved_candidates:
        if candidate.exists():
            return StgcnModelResolution(
                path=candidate,
                source="default",
                candidates=resolved_candidates,
            )

    expected_paths = ", ".join(str(path) for path in resolved_candidates)
    return StgcnModelResolution(
        path=None,
        source=None,
        message=(
            "ST-GCN model unavailable. "
            f"Place a pretrained weight at one of: {expected_paths} "
            f"or set {STGCN_MODEL_ENV}."
        ),
        candidates=resolved_candidates,
    )
