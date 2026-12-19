from __future__ import annotations

from dataclasses import dataclass, field


def _search_gallery(
    *,
    gallery_index: object,
    query_feature,
    top_k: int,
    settings: object,
    rerank_policy: object,
):
    search_with_optional_rerank = getattr(gallery_index, "search_with_optional_rerank", None)
    if callable(search_with_optional_rerank):
        repo_root = getattr(getattr(settings, "model", None), "repo_root", None)
        return search_with_optional_rerank(
            query_feature=query_feature,
            request_top_k=top_k,
            rerank_policy=rerank_policy,
            repo_root=repo_root,
        )
    return gallery_index.search(query_feature, top_k)  # type: ignore[union-attr]


def _read_match_field(match: object, dict_key: str, attr_name: str, default=None):
    if isinstance(match, dict):
        return match.get(dict_key, default)
    return getattr(match, attr_name, default)


def extract_player_id_from_img_id(img_id: str | None) -> int | None:
    if not img_id:
        return None
    prefix = str(img_id).split("_", 1)[0]
    return int(prefix) if prefix.isdigit() else None


@dataclass
class CandidateVote:
    img_id: str
    hits: int = 0
    weighted_score: float = 0.0
    score_sum: float = 0.0
    best_score: float = 0.0
    latest_score: float = 0.0

    @property
    def display_score(self) -> float:
        average = self.score_sum / self.hits if self.hits else 0.0
        return min(0.999999, max(self.latest_score, average * 0.65 + self.best_score * 0.35))


@dataclass
class GalleryIdentity:
    img_id: str
    player_id: int | None
    score: float


@dataclass
class IdentityVoteState:
    last_search_frame: int = -1
    votes: dict[str, CandidateVote] = field(default_factory=dict)

    def update(self, matches: list[object]) -> None:
        for rank, match in enumerate(matches):
            img_id = _read_match_field(match, "img_id", "img_id")
            score = float(_read_match_field(match, "score", "score", 0.0) or 0.0)
            if not img_id:
                continue
            vote = self.votes.setdefault(str(img_id), CandidateVote(img_id=str(img_id)))
            vote.hits += 1
            vote.score_sum += score
            vote.best_score = max(vote.best_score, score)
            vote.latest_score = score
            vote.weighted_score += score * max(1.0, 3.0 - rank * 0.45)

    def best_identity(self) -> GalleryIdentity | None:
        if not self.votes:
            return None
        best = max(
            self.votes.values(),
            key=lambda item: (item.weighted_score, item.hits, item.best_score, item.latest_score),
        )
        return GalleryIdentity(
            img_id=best.img_id,
            player_id=extract_player_id_from_img_id(best.img_id),
            score=round(best.display_score, 6),
        )


class GalleryIdentityResolver:
    def __init__(
        self,
        *,
        gallery_index: object,
        settings: object,
        rerank_policy: object,
        top_k: int = 3,
        refresh_gap: int = 2,
    ) -> None:
        self.gallery_index = gallery_index
        self.settings = settings
        self.rerank_policy = rerank_policy
        self.top_k = max(1, top_k)
        self.refresh_gap = max(1, refresh_gap)
        self.states: dict[int, IdentityVoteState] = {}

    def observe(self, person_id: int, feature, frame_index: int) -> None:
        state = self.states.setdefault(person_id, IdentityVoteState())
        if state.last_search_frame >= 0 and frame_index - state.last_search_frame < self.refresh_gap:
            return
        matches = _search_gallery(
            gallery_index=self.gallery_index,
            query_feature=feature,
            top_k=self.top_k,
            settings=self.settings,
            rerank_policy=self.rerank_policy,
        )
        state.update(list(matches))
        state.last_search_frame = frame_index

    def resolve(self, person_id: int | None) -> GalleryIdentity | None:
        if person_id is None:
            return None
        state = self.states.get(person_id)
        return state.best_identity() if state else None
