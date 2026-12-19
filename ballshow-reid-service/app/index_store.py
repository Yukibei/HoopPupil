from __future__ import annotations

import json
import logging
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

from app.reid.runtime.rerank_policy import RerankPolicy

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class GallerySearchHit:
    index: int
    img_id: str
    score: float
    path: str
    feature: np.ndarray = field(repr=False, compare=False)

    def to_search_item(self) -> dict[str, float | str]:
        return {
            "img_id": self.img_id,
            "score": float(self.score),
            "path": self.path,
        }

    def with_score(self, score: float) -> "GallerySearchHit":
        return GallerySearchHit(
            index=self.index,
            img_id=self.img_id,
            score=float(score),
            path=self.path,
            feature=self.feature,
        )


@dataclass
class GalleryIndex:
    features: np.ndarray
    ids: list[str]
    paths: list[str]

    def __post_init__(self) -> None:
        self.features = _normalize_rows(np.asarray(self.features, dtype=np.float32))

    @classmethod
    def load(cls, feature_path: str | Path, meta_path: str | Path) -> "GalleryIndex":
        feature_path = Path(feature_path)
        meta_path = Path(meta_path)
        features = np.load(feature_path)
        with meta_path.open("r", encoding="utf-8") as handle:
            meta = json.load(handle)
        ids = [item["img_id"] for item in meta]
        paths = [item["path"] for item in meta]
        return cls(features=features, ids=ids, paths=paths)

    def search(self, query_feature: np.ndarray, top_k: int) -> list[dict[str, float | str]]:
        return [item.to_search_item() for item in self.search_hits(query_feature, top_k)]

    def search_hits(self, query_feature: np.ndarray, top_k: int) -> list[GallerySearchHit]:
        if top_k <= 0:
            return []
        normalized_query = _normalize_vector(query_feature)
        similarities = self.features @ normalized_query
        top_indices = np.argsort(-similarities)[:top_k]
        return [
            GallerySearchHit(
                index=int(idx),
                img_id=self.ids[idx],
                score=float(similarities[idx]),
                path=self.paths[idx],
                feature=self.features[idx],
            )
            for idx in top_indices
        ]

    def search_with_optional_rerank(
        self,
        *,
        query_feature: np.ndarray,
        request_top_k: int,
        rerank_policy: RerankPolicy | None,
        repo_root: str | Path | None,
    ) -> list[GallerySearchHit]:
        if request_top_k <= 0:
            return []
        if rerank_policy is None or not rerank_policy.enabled:
            return self.search_hits(query_feature, request_top_k)

        search_top_k = rerank_policy.resolve_search_top_k(request_top_k)
        base_hits = self.search_hits(query_feature, search_top_k)
        if len(base_hits) < 2 or repo_root is None:
            return base_hits[:request_top_k]

        from app.reid.search.postprocess.rerank_result_merger import (
            merge_reranked_results,
            resolve_rerank_window,
        )
        from app.reid.search.postprocess.topk_rerank import run_topk_rerank

        rerank_window = resolve_rerank_window(
            request_top_k=request_top_k,
            candidate_count=len(base_hits),
        )
        if rerank_window < 2:
            return base_hits[:request_top_k]

        try:
            reranked_hits = run_topk_rerank(
                query_feature=query_feature,
                candidates=base_hits[:rerank_window],
                repo_root=Path(repo_root),
                k1=rerank_policy.k1,
                k2=rerank_policy.k2,
                lambda_value=rerank_policy.lambda_value,
            )
        except Exception:
            logger.exception(
                "Top-k rerank failed, fallback to baseline: request_top_k=%s search_top_k=%s rerank_window=%s",
                request_top_k,
                search_top_k,
                rerank_window,
            )
            return base_hits[:request_top_k]

        return merge_reranked_results(
            base_hits=base_hits,
            reranked_hits=reranked_hits,
            request_top_k=request_top_k,
        )


def _normalize_rows(array: np.ndarray) -> np.ndarray:
    if array.size == 0:
        return np.asarray(array, dtype=np.float32)
    norms = np.linalg.norm(array, axis=1, keepdims=True)
    norms = np.clip(norms, a_min=1e-12, a_max=None)
    return array / norms


def _normalize_vector(array: np.ndarray) -> np.ndarray:
    normalized = _normalize_rows(np.asarray(array, dtype=np.float32).reshape(1, -1))
    return normalized[0]


def save_gallery_index(
    features: np.ndarray,
    items: list[dict[str, str]],
    feature_path: str | Path,
    meta_path: str | Path,
) -> None:
    feature_path = Path(feature_path)
    meta_path = Path(meta_path)
    feature_path.parent.mkdir(parents=True, exist_ok=True)
    meta_path.parent.mkdir(parents=True, exist_ok=True)
    np.save(feature_path, _normalize_rows(np.asarray(features, dtype=np.float32)))
    with meta_path.open("w", encoding="utf-8") as handle:
        json.dump(items, handle, ensure_ascii=True, indent=2)
