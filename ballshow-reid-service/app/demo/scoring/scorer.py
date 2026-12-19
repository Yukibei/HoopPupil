"""进球判定与得分归属 — v4 双层规则 + 分层确认。"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Callable

from .attribution import remember_track_snapshots, resolve_scorer, TrackSnapshot
from .detector import FrameDetections
from .identity import GalleryIdentity
from .rules import (
    ConfirmLevel,
    ScoringSignals,
    WindowFrame,
    check_ball_near_rim,
    check_loose_pass,
    check_strict_pass,
    compute_confidence,
    confirm_score,
    count_made_votes,
    count_shoot_votes,
)

logger = logging.getLogger(__name__)

SCORE_COOLDOWN_FRAMES = 30
WINDOW_BEFORE = 8
WINDOW_AFTER = 6


@dataclass
class ScoreEvent:
    """一次得分事件。"""
    frame_idx: int
    time_sec: float
    person_id: int | None
    confidence: float
    level: ConfirmLevel
    trigger: str
    signals: ScoringSignals | None = None
    ball_pos: tuple[float, float] | None = None
    rim_pos: tuple[float, float] | None = None
    gallery_player_id: int | None = None
    gallery_img_id: str | None = None
    gallery_score: float | None = None

    @property
    def is_highlight_worthy(self) -> bool:
        """strong + medium 进正式集锦。"""
        return self.level in (ConfirmLevel.STRONG, ConfirmLevel.MEDIUM)


class ScoringContext:
    """跨帧得分判定上下文。"""

    def __init__(
        self,
        fps: float,
        conf_high: float = 0.60,
        conf_med: float = 0.45,
        target_player_id: int | None = None,
        target_img_id: str | None = None,
    ):
        self.fps = fps
        self.conf_high = conf_high
        self.conf_med = conf_med
        self.target_player_id = target_player_id
        self.target_img_id = target_img_id
        self.events: list[ScoreEvent] = []
        self._last_score_frame = -999
        self._buffer: list[WindowFrame] = []
        self._max_buffer = WINDOW_BEFORE + WINDOW_AFTER + 10
        self._ball_history: list[tuple[int, float, float]] = []
        self._track_history: list[TrackSnapshot] = []

    @property
    def highlight_events(self) -> list[ScoreEvent]:
        return [e for e in self.events if e.is_highlight_worthy]

    @property
    def audit_events(self) -> list[ScoreEvent]:
        return [e for e in self.events if not e.is_highlight_worthy]

    def process_frame(
        self,
        detections: FrameDetections,
        person_map: dict[int, int] | None = None,
        tracks: list | None = None,
        identity_lookup: Callable[[int | None], GalleryIdentity | None] | None = None,
    ) -> ScoreEvent | None:
        frame_idx = detections.frame_idx
        wf = self._cache_frame(detections)
        self._update_ball_history(detections)
        self._update_track_history(frame_idx, person_map, tracks, identity_lookup)

        if frame_idx - self._last_score_frame < SCORE_COOLDOWN_FRAMES:
            return None
        if not self._check_proximity_trigger(wf):
            return None

        window = self._collect_window(frame_idx)
        if len(window) < 2:
            return None

        signals = ScoringSignals(
            strict_pass=check_strict_pass(window),
            loose_pass=check_loose_pass(window),
            ball_near_rim=check_ball_near_rim(window),
            shoot_votes=count_shoot_votes(window, conf_high=self.conf_high),
            made_votes=count_made_votes(
                window, conf_high=self.conf_high, conf_med=self.conf_med,
            ),
        )

        confirmed, level, trigger = confirm_score(signals, self.fps)
        if not confirmed or level is None:
            return None

        scorer_pid = self._attribute_scorer(
            frame_idx,
            person_map,
            tracks,
            identity_lookup,
        )
        conf = compute_confidence(signals, level)
        identity = identity_lookup(scorer_pid) if callable(identity_lookup) else None

        event = ScoreEvent(
            frame_idx=frame_idx, time_sec=frame_idx / self.fps,
            person_id=scorer_pid, confidence=conf, level=level,
            trigger=trigger, signals=signals,
            ball_pos=wf.ball_pos, rim_pos=wf.rim_pos,
            gallery_player_id=identity.player_id if identity else None,
            gallery_img_id=identity.img_id if identity else None,
            gallery_score=identity.score if identity else None,
        )
        self.events.append(event)
        self._last_score_frame = frame_idx

        tag = "SCORE" if event.is_highlight_worthy else "AUDIT"
        logger.info(
            "[%s] frame=%d time=%.1fs person=%s conf=%.2f level=%s "
            "trigger=%s strict=%s loose=%s near=%s shoot=%s made=%s",
            tag, frame_idx, event.time_sec,
            f"P{scorer_pid}" if scorer_pid else "?",
            conf, level.value, trigger,
            signals.strict_pass, signals.loose_pass, signals.ball_near_rim,
            signals.shoot_votes.value, signals.made_votes.value,
        )
        return event

    def _cache_frame(self, dets: FrameDetections) -> WindowFrame:
        wf = WindowFrame(frame_idx=dets.frame_idx)
        if dets.has_ball:
            b = dets.balls[0]
            wf.ball_pos = (b.x, b.y)
        if dets.has_rim:
            r = dets.rims[0]
            wf.rim_pos = (r.x, r.y)
            wf.rim_size = (r.width, r.height)
        if dets.shoots:
            wf.shoot_conf = max(s.confidence for s in dets.shoots)
        if dets.mades:
            wf.made_conf = max(m.confidence for m in dets.mades)
        self._buffer.append(wf)
        if len(self._buffer) > self._max_buffer:
            self._buffer = self._buffer[-self._max_buffer:]
        return wf

    def _update_ball_history(self, dets: FrameDetections) -> None:
        if dets.has_ball:
            b = dets.balls[0]
            self._ball_history.append((dets.frame_idx, b.x, b.y))
            if len(self._ball_history) > 50:
                self._ball_history = self._ball_history[-50:]

    @staticmethod
    def _check_proximity_trigger(wf: WindowFrame) -> bool:
        if wf.ball_pos is None or wf.rim_pos is None or wf.rim_size is None:
            return False
        bx, by = wf.ball_pos
        rx, ry = wf.rim_pos
        rw, rh = wf.rim_size
        return abs(bx - rx) <= 1.5 * rw and (ry - 3.0 * rh) <= by <= (ry + 1.0 * rh)

    def _collect_window(self, anchor: int) -> list[WindowFrame]:
        start = anchor - WINDOW_BEFORE
        end = anchor + WINDOW_AFTER
        return [wf for wf in self._buffer if start <= wf.frame_idx <= end]

    def _update_track_history(
        self,
        frame_idx: int,
        person_map: dict[int, int] | None,
        tracks: list | None,
        identity_lookup: Callable[[int | None], GalleryIdentity | None] | None = None,
    ) -> None:
        remember_track_snapshots(
            self._track_history,
            frame_idx,
            person_map,
            tracks,
            identity_lookup,
            self._matches_target_identity,
        )

    def _attribute_scorer(
        self, frame_idx: int,
        person_map: dict[int, int] | None,
        tracks: list | None,
        identity_lookup: Callable[[int | None], GalleryIdentity | None] | None = None,
    ) -> int | None:
        scorer = resolve_scorer(
            frame_idx,
            self._ball_history,
            self._track_history,
            person_map,
            tracks,
            identity_lookup,
            self._has_target_filter(),
            self._matches_target_identity,
        )
        if scorer is None and self._has_target_filter():
            logger.debug(
                "scorer attribution skipped at frame=%d: target player missing or below gate",
                frame_idx,
            )
        return scorer

    def _has_target_filter(self) -> bool:
        return self.target_player_id is not None or bool(self.target_img_id)

    def _matches_target_identity(self, identity: GalleryIdentity | None) -> bool:
        if identity is None:
            return False
        if self.target_player_id is not None and identity.player_id == self.target_player_id:
            return True
        if self.target_img_id and identity.img_id == self.target_img_id:
            return True
        return False
