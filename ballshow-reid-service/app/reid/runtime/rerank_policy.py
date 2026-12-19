from __future__ import annotations

from dataclasses import dataclass

from app.config import RerankSettings


@dataclass(frozen=True)
class RerankPolicy:
    enabled: bool
    candidate_top_k: int
    max_candidate_top_k: int
    k1: int
    k2: int
    lambda_value: float

    def resolve_search_top_k(self, request_top_k: int) -> int:
        effective_request_top_k = max(1, int(request_top_k))
        return min(max(effective_request_top_k, self.candidate_top_k), self.max_candidate_top_k)


def build_rerank_policy(settings: RerankSettings) -> RerankPolicy:
    candidate_top_k = max(1, settings.candidate_top_k)
    max_candidate_top_k = max(candidate_top_k, settings.max_candidate_top_k)
    return RerankPolicy(
        enabled=settings.enabled,
        candidate_top_k=candidate_top_k,
        max_candidate_top_k=max_candidate_top_k,
        k1=max(1, settings.k1),
        k2=max(1, settings.k2),
        lambda_value=min(max(settings.lambda_value, 0.0), 1.0),
    )
