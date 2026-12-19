from __future__ import annotations

import logging
from typing import Any

import cv2
import numpy as np

from app.court.analysis.constants import COURT_MARGIN
from app.court.rendering.court_template import FULL_COURT_LENGTH, FULL_COURT_WIDTH

logger = logging.getLogger(__name__)


class AnalysisTeamOps:
    @staticmethod
    def _extract_simple_feature(
        frame: np.ndarray,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
    ) -> np.ndarray:
        crop = frame[max(0, int(y1)):int(y2), max(0, int(x1)):int(x2)]
        if crop.size == 0:
            return np.zeros(128, dtype=np.float32)
        hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
        hist = cv2.calcHist([hsv], [0, 1], None, [16, 8], [0, 180, 0, 256])
        feat = hist.flatten().astype(np.float32)
        norm = np.linalg.norm(feat)
        return feat / norm if norm > 0 else feat

    def _collect_team_data(
        self,
        frame: np.ndarray,
        active_tracks: dict[int, Any],
        frame_idx: int,
        fps: float,
        all_trajectories: dict[str, list[tuple[float, float, float]]],
        team_a_ids: set[str],
        team_b_ids: set[str],
    ) -> tuple[
        dict[int, str],
        list[tuple[float, float, int]],
        list[tuple[float, float, int]],
        list[tuple[float, float]],
    ]:
        team_assignments: dict[int, str] = {}
        team_a_list: list[tuple[float, float, int]] = []
        team_b_list: list[tuple[float, float, int]] = []
        referee_list: list[tuple[float, float]] = []
        for track_id, track in active_tracks.items():
            if not self._calibrator.is_calibrated:
                continue

            foot_x = (track.x1 + track.x2) / 2
            foot_y = track.y2
            try:
                court_x, court_y = self._calibrator.transform_point(foot_x, foot_y)
            except RuntimeError:
                continue
            if not self._is_on_court(court_x, court_y):
                continue

            if getattr(track, "label", "player") == "referee":
                referee_list.append((court_x, court_y))
                continue

            if track_id not in self._track_to_person:
                feature = self._extract_reid_feature(frame, track)
                if feature is not None:
                    pid, event_type = self._person_registry.update(track_id, feature, frame_idx)
                    self._track_to_person[track_id] = pid
                    if event_type == "recovered":
                        self._recovery_count += 1
                        logger.debug(
                            "ReID recovered: track %d -> person %d (frame %d)",
                            track_id,
                            pid,
                            frame_idx,
                        )
                else:
                    self._track_to_person[track_id] = track_id

            person_id = self._track_to_person.get(track_id, track_id)
            frame_team = self._team_classifier.classify(
                frame,
                int(track.x1),
                int(track.y1),
                int(track.x2),
                int(track.y2),
            )
            team = self._vote_team(person_id, frame_team)
            team_assignments[track_id] = team
            court_x, court_y = self._smooth_player_position(person_id, court_x, court_y)
            traj_key = f"P{person_id}"
            all_trajectories.setdefault(traj_key, []).append((court_x, court_y, frame_idx / fps))
            if team == "A":
                team_a_list.append((court_x, court_y, person_id))
                team_a_ids.add(traj_key)
                team_b_ids.discard(traj_key)
            else:
                team_b_list.append((court_x, court_y, person_id))
                team_b_ids.add(traj_key)
                team_a_ids.discard(traj_key)
        return team_assignments, team_a_list, team_b_list, referee_list

    def _vote_team(self, person_id: int, frame_team: str) -> str:
        votes = self._person_team_votes.setdefault(person_id, {"A": 0, "B": 0})
        votes[frame_team] += 1
        return "A" if votes["A"] >= votes["B"] else "B"

    def _reset_temporal_state(self) -> None:
        self._player_position_ema.clear()
        self._person_team_votes.clear()
        self._current_on_court_player_count = 0
        self._current_on_court_referee_count = 0
        reset_minimap = getattr(self._minimap, "reset_temporal_state", None)
        if callable(reset_minimap):
            reset_minimap()

    def _smooth_player_position(self, person_id: int, court_x: float, court_y: float) -> tuple[float, float]:
        previous = self._player_position_ema.get(person_id)
        if previous is None:
            smoothed = (court_x, court_y)
        else:
            alpha = self._player_ema_alpha
            smoothed = (
                alpha * court_x + (1.0 - alpha) * previous[0],
                alpha * court_y + (1.0 - alpha) * previous[1],
            )
        self._player_position_ema[person_id] = smoothed
        return smoothed

    def _extract_reid_feature(self, frame: np.ndarray, track: Any) -> np.ndarray | None:
        try:
            if self._reid_extractor is not None:
                crop = frame[max(0, int(track.y1)):int(track.y2), max(0, int(track.x1)):int(track.x2)]
                if crop.size == 0:
                    return None
                return self._reid_extractor.extract(crop)
            return self._extract_simple_feature(frame, track.x1, track.y1, track.x2, track.y2)
        except Exception:
            logger.debug("Feature extraction failed for track %s", getattr(track, "track_id", "?"))
            return None

    @staticmethod
    def _is_on_court(x: float, y: float) -> bool:
        return (
            -COURT_MARGIN <= x <= FULL_COURT_LENGTH + COURT_MARGIN
            and -COURT_MARGIN <= y <= FULL_COURT_WIDTH + COURT_MARGIN
        )
