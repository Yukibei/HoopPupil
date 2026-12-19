from __future__ import annotations

import importlib.util
from functools import lru_cache
from pathlib import Path

import numpy as np
import torch

from app.index_store import GallerySearchHit


def run_topk_rerank(
    *,
    query_feature: np.ndarray,
    candidates: list[GallerySearchHit],
    repo_root: Path,
    k1: int,
    k2: int,
    lambda_value: float,
) -> list[GallerySearchHit]:
    if len(candidates) < 2:
        return list(candidates)

    topk_reranking = _load_topk_reranking(str(_resolve_module_path(repo_root)))
    query_tensor = torch.from_numpy(_normalize_vector(query_feature).reshape(1, -1))
    gallery_tensor = torch.from_numpy(
        np.stack([_normalize_vector(candidate.feature) for candidate in candidates], axis=0)
    )
    distmat = topk_reranking(
        query_tensor,
        gallery_tensor,
        top_k=len(candidates),
        k1=k1,
        k2=k2,
        lambda_value=lambda_value,
    )
    reranked_distances = np.asarray(distmat[0], dtype=np.float32)
    reranked_order = np.argsort(reranked_distances)
    return [
        candidates[int(index)].with_score(1.0 - float(reranked_distances[int(index)]))
        for index in reranked_order
    ]


def _resolve_module_path(repo_root: Path) -> Path:
    module_path = repo_root / "utils" / "topk_reranking.py"
    if not module_path.exists():
        raise FileNotFoundError(f"Top-k rerank module not found: {module_path}")
    return module_path


@lru_cache(maxsize=4)
def _load_topk_reranking(module_path: str):
    module_file = Path(module_path)
    module_name = f"ballshow_topk_reranking_{abs(hash(module_path))}"
    spec = importlib.util.spec_from_file_location(module_name, module_file)
    if spec is None or spec.loader is None:
        raise ImportError(f"Unable to load rerank module spec: {module_file}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    topk_reranking = getattr(module, "topk_reranking", None)
    if not callable(topk_reranking):
        raise ImportError(f"topk_reranking() not found in: {module_file}")
    return topk_reranking


def _normalize_vector(feature: np.ndarray) -> np.ndarray:
    vector = np.asarray(feature, dtype=np.float32).reshape(1, -1)
    norms = np.linalg.norm(vector, axis=1, keepdims=True)
    norms = np.clip(norms, a_min=1e-12, a_max=None)
    return (vector / norms)[0]
