from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from pathlib import Path

import cv2
from PIL import Image

from app.demo.detector import Detection, PlayerDetector
from app.demo.person_registry import PersonRegistry
from app.demo.tracker import SimpleTracker

logger = logging.getLogger(__name__)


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


def _iter_sampled_frames(video_path: Path, frame_interval: int):
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise RuntimeError(f"无法打开视频: {video_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    source_frame_index = 0
    sampled_frame_index = 0
    try:
        while True:
            ok, frame_bgr = cap.read()
            if not ok:
                break
            if source_frame_index % frame_interval == 0:
                sampled_frame_index += 1
                yield sampled_frame_index, source_frame_index / fps if fps > 0 else 0.0, frame_bgr
            source_frame_index += 1
    finally:
        cap.release()


def _crop_player(frame_rgb, det: Detection | object) -> Image.Image:
    height, width = frame_rgb.shape[:2]
    x1 = max(0, int(getattr(det, "x1")))
    y1 = max(0, int(getattr(det, "y1")))
    x2 = min(width, int(getattr(det, "x2")))
    y2 = min(height, int(getattr(det, "y2")))
    return Image.fromarray(frame_rgb[y1:y2, x1:x2])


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
        avg_score = self.score_sum / self.hits if self.hits else 0.0
        return min(0.999999, max(self.latest_score, avg_score * 0.65 + self.best_score * 0.35))


@dataclass
class PersonVoteState:
    observations: int = 0
    last_search_frame: int = -1
    votes: dict[str, CandidateVote] = field(default_factory=dict)

    def update(self, matches: list[object], frame_index: int) -> None:
        self.observations += 1
        self.last_search_frame = frame_index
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

    def best_candidate(self) -> CandidateVote | None:
        if not self.votes:
            return None
        return max(
            self.votes.values(),
            key=lambda item: (item.weighted_score, item.hits, item.best_score, item.latest_score),
        )


def _read_match_field(match: object, dict_key: str, attr_name: str, default=None):
    if isinstance(match, dict):
        return match.get(dict_key, default)
    return getattr(match, attr_name, default)


class TrackedVideoQueryEngine:
    def __init__(self) -> None:
        self.detector = PlayerDetector(conf_threshold=0.42, min_area=2800, nms_iou=0.42)

    def query(
        self,
        *,
        video_path: Path,
        frame_interval: int,
        top_k: int,
        adapter: object,
        gallery_index: object,
        settings: object,
        rerank_policy: object,
    ) -> dict[str, object]:
        tracker = SimpleTracker(high_thresh=0.5, low_thresh=0.2, max_lost=max(4, frame_interval // 10 + 2))
        registry = PersonRegistry(match_threshold=0.72, feature_momentum=0.85)
        vote_states: dict[int, PersonVoteState] = {}
        frame_results: list[dict[str, object]] = []
        start_time = time.perf_counter()

        for frame_index, timestamp_sec, frame_bgr in _iter_sampled_frames(video_path, max(1, frame_interval)):
            detections = self._select_detections(self.detector.detect(frame_bgr))
            tracks = tracker.update(detections)
            frame_rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
            person_results: dict[int, dict[str, object]] = {}

            for track in tracks:
                crop = _crop_player(frame_rgb, track)
                if crop.size[0] < 48 or crop.size[1] < 72:
                    continue

                feature = adapter.extract_features([crop])[0]
                person_id, _event_type = registry.update(track.track_id, feature, frame_index)
                state = vote_states.setdefault(person_id, PersonVoteState())
                should_refresh = (
                    state.last_search_frame < 0
                    or frame_index - state.last_search_frame >= 2
                    or track.age <= 2
                )
                if should_refresh:
                    matches = _search_gallery(
                        gallery_index=gallery_index,
                        query_feature=feature,
                        top_k=top_k,
                        settings=settings,
                        rerank_policy=rerank_policy,
                    )
                    state.update(list(matches), frame_index)

                candidate = state.best_candidate()
                if candidate is None:
                    continue

                payload = {
                    "img_id": candidate.img_id,
                    "score": round(candidate.display_score, 6),
                    "person_id": person_id,
                    "track_id": track.track_id,
                }
                current = person_results.get(person_id)
                if current is None or float(payload["score"]) > float(current["score"]):
                    person_results[person_id] = payload

            frame_results.append(
                {
                    "frame_index": frame_index,
                    "timestamp_sec": round(timestamp_sec, 4),
                    "results": sorted(person_results.values(), key=lambda item: item["score"], reverse=True),
                }
            )

        cost_ms = int((time.perf_counter() - start_time) * 1000)
        logger.info("视频检索完成(跟踪增强): %d 帧, 耗时 %dms", len(frame_results), cost_ms)
        return {
            "frames": frame_results,
            "total_frames": len(frame_results),
            "cost_ms": cost_ms,
        }

    @staticmethod
    def _select_detections(detections: list[Detection]) -> list[Detection]:
        if len(detections) <= 8:
            return detections
        return sorted(
            detections,
            key=lambda det: ((det.x2 - det.x1) * (det.y2 - det.y1), det.conf),
            reverse=True,
        )[:8]


_ENGINE: TrackedVideoQueryEngine | None = None


def get_tracked_video_query_engine() -> TrackedVideoQueryEngine:
    global _ENGINE
    if _ENGINE is None:
        _ENGINE = TrackedVideoQueryEngine()
    return _ENGINE
