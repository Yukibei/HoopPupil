from __future__ import annotations

from dataclasses import dataclass
from typing import Callable

from .identity import GalleryIdentity

SCORER_LOOKBACK_FRAMES = 18
TRACK_HISTORY_LIMIT = 90
MIN_TARGET_SCORER_SCORE = 2.8
MIN_TARGET_SCORER_MARGIN = 1.1


@dataclass(frozen=True)
class TrackSnapshot:
    frame_idx: int
    person_id: int
    x1: float
    y1: float
    x2: float
    y2: float
    age: int = 0
    matches_target: bool = False


@dataclass(frozen=True)
class ScorerCandidate:
    person_id: int
    score: float
    matches_target: bool = False


def remember_track_snapshots(
    track_history: list[TrackSnapshot],
    frame_idx: int,
    person_map: dict[int, int] | None,
    tracks: list | None,
    identity_lookup: Callable[[int | None], GalleryIdentity | None] | None,
    target_matcher: Callable[[GalleryIdentity | None], bool],
) -> None:
    snapshots = capture_track_snapshots(
        frame_idx,
        person_map,
        tracks,
        identity_lookup,
        target_matcher,
    )
    if not snapshots:
        return
    track_history.extend(snapshots)
    if len(track_history) > TRACK_HISTORY_LIMIT:
        del track_history[:-TRACK_HISTORY_LIMIT]


def capture_track_snapshots(
    frame_idx: int,
    person_map: dict[int, int] | None,
    tracks: list | None,
    identity_lookup: Callable[[int | None], GalleryIdentity | None] | None,
    target_matcher: Callable[[GalleryIdentity | None], bool],
) -> list[TrackSnapshot]:
    if not person_map or not tracks:
        return []

    snapshots: list[TrackSnapshot] = []
    for track in tracks:
        person_id = person_map.get(track.track_id)
        if person_id is None:
            continue
        identity = identity_lookup(person_id) if callable(identity_lookup) else None
        snapshots.append(
            TrackSnapshot(
                frame_idx=frame_idx,
                person_id=person_id,
                x1=float(track.x1),
                y1=float(track.y1),
                x2=float(track.x2),
                y2=float(track.y2),
                age=int(getattr(track, "age", 0)),
                matches_target=target_matcher(identity),
            )
        )
    return snapshots


def resolve_scorer(
    frame_idx: int,
    ball_history: list[tuple[int, float, float]],
    track_history: list[TrackSnapshot],
    person_map: dict[int, int] | None,
    tracks: list | None,
    identity_lookup: Callable[[int | None], GalleryIdentity | None] | None,
    has_target_filter: bool,
    target_matcher: Callable[[GalleryIdentity | None], bool],
) -> int | None:
    lookback = _select_lookback(frame_idx, ball_history)
    if not lookback:
        return None

    candidates = _build_snapshot_candidates(
        frame_idx,
        lookback,
        _recent_snapshots(frame_idx, track_history),
    )
    if not candidates:
        candidates = _build_snapshot_candidates(
            frame_idx,
            lookback,
            capture_track_snapshots(
                frame_idx,
                person_map,
                tracks,
                identity_lookup,
                target_matcher,
            ),
        )
    if not candidates:
        return None

    ranked = sorted(candidates, key=lambda candidate: candidate.score, reverse=True)
    best_candidate = ranked[0]
    if not has_target_filter:
        return best_candidate.person_id

    if not best_candidate.matches_target or best_candidate.score < MIN_TARGET_SCORER_SCORE:
        return None
    if len(ranked) > 1 and best_candidate.score < ranked[1].score * MIN_TARGET_SCORER_MARGIN:
        return None
    return best_candidate.person_id


def _select_lookback(
    frame_idx: int,
    ball_history: list[tuple[int, float, float]],
) -> list[tuple[int, float, float]]:
    lookback = [
        (hist_frame, ball_x, ball_y)
        for hist_frame, ball_x, ball_y in ball_history
        if frame_idx - SCORER_LOOKBACK_FRAMES <= hist_frame < frame_idx
    ]
    if lookback or not ball_history:
        return lookback
    return [ball_history[-1]]


def _recent_snapshots(
    frame_idx: int,
    track_history: list[TrackSnapshot],
) -> list[TrackSnapshot]:
    return [
        snapshot for snapshot in track_history
        if frame_idx - SCORER_LOOKBACK_FRAMES <= snapshot.frame_idx <= frame_idx
    ]


def _build_snapshot_candidates(
    frame_idx: int,
    lookback: list[tuple[int, float, float]],
    snapshots: list[TrackSnapshot],
) -> list[ScorerCandidate]:
    best_by_person: dict[int, ScorerCandidate] = {}
    for snapshot in snapshots:
        score = _score_snapshot(frame_idx, snapshot, lookback)
        if score <= 0:
            continue
        existing = best_by_person.get(snapshot.person_id)
        candidate = ScorerCandidate(
            person_id=snapshot.person_id,
            score=score if existing is None else max(existing.score, score),
            matches_target=snapshot.matches_target or (existing.matches_target if existing else False),
        )
        best_by_person[snapshot.person_id] = candidate
    return list(best_by_person.values())


def _score_snapshot(
    frame_idx: int,
    snapshot: TrackSnapshot,
    lookback: list[tuple[int, float, float]],
) -> float:
    width = max(1.0, snapshot.x2 - snapshot.x1)
    height = max(1.0, snapshot.y2 - snapshot.y1)
    center_x = (snapshot.x1 + snapshot.x2) / 2
    anchors = (
        (center_x, snapshot.y1 + height * 0.22, 1.35),
        (snapshot.x1 + width * 0.28, snapshot.y1 + height * 0.38, 1.20),
        (snapshot.x1 + width * 0.72, snapshot.y1 + height * 0.38, 1.20),
        (center_x, snapshot.y1 + height * 0.52, 0.95),
        (center_x, snapshot.y2, 0.30),
    )
    distance_scale = max(35.0, height * 0.48 + width * 0.18)
    total = 0.0
    recent_points = list(reversed(lookback))
    for recent_rank, (ball_frame, ball_x, ball_y) in enumerate(recent_points):
        temporal_weight = 1.0 / (1.0 + abs(snapshot.frame_idx - ball_frame) * 0.35)
        if temporal_weight < 0.18:
            continue
        recency_weight = 1.0 + max(0, len(recent_points) - recent_rank - 1) * 0.08
        for anchor_x, anchor_y, anchor_weight in anchors:
            dist = ((anchor_x - ball_x) ** 2 + (anchor_y - ball_y) ** 2) ** 0.5
            closeness = 1.0 / (1.0 + dist / distance_scale)
            total += closeness * anchor_weight * temporal_weight * recency_weight
    age_bonus = 1.0 + min(0.15, max(0, snapshot.age - 2) * 0.03)
    return total * age_bonus
