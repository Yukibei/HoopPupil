from __future__ import annotations

from typing import Any


class AnalysisRuntimeOps:
    def _reset_runtime_counts(self) -> None:
        self._current_on_court_player_count = 0
        self._current_on_court_referee_count = 0
        self._peak_on_court_player_count = 0
        self._peak_on_court_referee_count = 0
        self._peak_active_tracks = 0
        self._peak_player_detections = 0
        self._peak_referee_detections = 0

    def _update_runtime_counts(
        self,
        detections: list[Any],
        tracks: list[Any],
        team_a_list: list[tuple[float, float, int]],
        team_b_list: list[tuple[float, float, int]],
        referee_list: list[tuple[float, float]],
    ) -> None:
        player_detections = sum(
            1 for detection in detections if getattr(detection, "label", "player") != "referee"
        )
        referee_detections = sum(
            1 for detection in detections if getattr(detection, "label", "player") == "referee"
        )
        active_player_tracks = sum(
            1 for track in tracks if track.is_active and getattr(track, "label", "player") != "referee"
        )
        self._current_on_court_player_count = len(team_a_list) + len(team_b_list)
        self._current_on_court_referee_count = len(referee_list)
        self._peak_on_court_player_count = max(
            self._peak_on_court_player_count, self._current_on_court_player_count
        )
        self._peak_on_court_referee_count = max(
            self._peak_on_court_referee_count, self._current_on_court_referee_count
        )
        self._peak_active_tracks = max(self._peak_active_tracks, active_player_tracks)
        self._peak_player_detections = max(self._peak_player_detections, player_detections)
        self._peak_referee_detections = max(self._peak_referee_detections, referee_detections)