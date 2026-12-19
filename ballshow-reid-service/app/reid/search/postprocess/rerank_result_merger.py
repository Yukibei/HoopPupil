from __future__ import annotations

from app.index_store import GallerySearchHit

_RERANK_REQUEST_CAP = 50


def resolve_rerank_window(*, request_top_k: int, candidate_count: int) -> int:
    if candidate_count <= 0:
        return 0
    if request_top_k > _RERANK_REQUEST_CAP:
        return min(_RERANK_REQUEST_CAP, candidate_count)
    return candidate_count


def merge_reranked_results(
    *,
    base_hits: list[GallerySearchHit],
    reranked_hits: list[GallerySearchHit],
    request_top_k: int,
) -> list[GallerySearchHit]:
    if request_top_k <= 0:
        return []
    if not reranked_hits:
        return list(base_hits[:request_top_k])
    reranked_count = len(reranked_hits)
    merged_hits = list(reranked_hits) + list(base_hits[reranked_count:])
    return merged_hits[:request_top_k]
