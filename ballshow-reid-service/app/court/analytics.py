from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Dict, List, Tuple


@dataclass
class PlayerStats:
    track_id: str
    total_distance_m: float
    avg_speed_kmh: float
    max_speed_kmh: float
    active_time_sec: float
    stationary_ratio: float
    zone_time_sec: Dict[str, float] = field(default_factory=dict)


@dataclass
class TeamStats:
    avg_spacing_m: float
    convex_hull_area_m2: float


@dataclass
class AnalyticsResult:
    player_stats: List[PlayerStats] = field(default_factory=list)
    summary: Dict[str, float] = field(default_factory=dict)
    team_a_avg_spacing_m: float = 0.0
    team_b_avg_spacing_m: float = 0.0


_COURT_LENGTH = 28.65
_HALF_COURT_X = 14.325
_COURT_CENTER_Y = 7.62
_PAINT_DEPTH = 5.79
_PAINT_HALF_WIDTH = 2.44
_MIDRANGE_DEPTH = 8.84
_MAX_REASONABLE_SPEED_MS = 11.0
_MAX_SINGLE_STEP_M = 1.5
_MIN_SEGMENT_DT = 0.02


TrajectoryPoint = Tuple[float, float, float]
TrajectoryMap = Dict[str, List[TrajectoryPoint]]


def classify_zone(x: float, y: float) -> str:
    half = "L" if x < _HALF_COURT_X else "R"
    baseline_x = x if x < _HALF_COURT_X else _COURT_LENGTH - x
    center_offset_y = round(abs(y - _COURT_CENTER_Y), 6)

    if baseline_x <= _PAINT_DEPTH and center_offset_y <= _PAINT_HALF_WIDTH:
        return f"{half}-paint"
    if baseline_x <= _MIDRANGE_DEPTH:
        return f"{half}-midrange"
    return f"{half}-perimeter"


def _compute_zone_time(traj_sorted: List[TrajectoryPoint]) -> Dict[str, float]:
    zone_time: Dict[str, float] = {}
    for index in range(1, len(traj_sorted)):
        zone = classify_zone(traj_sorted[index - 1][0], traj_sorted[index - 1][1])
        delta_t = traj_sorted[index][2] - traj_sorted[index - 1][2]
        if delta_t > 0:
            zone_time[zone] = zone_time.get(zone, 0.0) + delta_t
    return {zone: round(seconds, 2) for zone, seconds in zone_time.items()}


def _euclidean(point_a: Tuple[float, float], point_b: Tuple[float, float]) -> float:
    return math.sqrt((point_b[0] - point_a[0]) ** 2 + (point_b[1] - point_a[1]) ** 2)


def _compute_speed_windows(
    trajectory: List[TrajectoryPoint],
    window_sec: float = 0.5,
) -> List[float]:
    if len(trajectory) < 2:
        return []

    speeds: List[float] = []
    window_start = 0
    for window_end in range(1, len(trajectory)):
        start_time = trajectory[window_start][2]
        end_time = trajectory[window_end][2]
        delta_t = end_time - start_time
        if delta_t < window_sec and window_end != len(trajectory) - 1:
            continue
        if delta_t > 1e-6:
            distance = 0.0
            for index in range(window_start, window_end):
                segment_distance = _euclidean(
                    (trajectory[index][0], trajectory[index][1]),
                    (trajectory[index + 1][0], trajectory[index + 1][1]),
                )
                if segment_distance <= _MAX_SINGLE_STEP_M:
                    distance += segment_distance
            speeds.append(distance / delta_t)
        window_start = window_end
    return speeds


def compute_team_spacing(trajectories: TrajectoryMap, team_ids: set[str]) -> float:
    if len(team_ids) < 2:
        return 0.0

    time_resolution = 0.1
    time_buckets: Dict[int, List[Tuple[float, float]]] = {}
    for track_id in team_ids:
        trajectory = trajectories.get(track_id)
        if not trajectory:
            continue
        for x_pos, y_pos, timestamp in trajectory:
            bucket = round(timestamp / time_resolution)
            time_buckets.setdefault(bucket, []).append((x_pos, y_pos))

    total_spacing = 0.0
    valid_frames = 0
    for positions in time_buckets.values():
        if len(positions) < 2:
            continue
        pair_sum = 0.0
        pair_count = 0
        for index in range(len(positions)):
            for other_index in range(index + 1, len(positions)):
                pair_sum += _euclidean(positions[index], positions[other_index])
                pair_count += 1
        total_spacing += pair_sum / pair_count
        valid_frames += 1

    if valid_frames == 0:
        return 0.0
    return round(total_spacing / valid_frames, 2)


def compute_player_stats(
    trajectories: TrajectoryMap,
    min_trajectory_length: int = 5,
) -> List[PlayerStats]:
    results: List[PlayerStats] = []

    for track_id, trajectory in trajectories.items():
        if len(trajectory) < min_trajectory_length:
            continue

        traj_sorted = sorted(trajectory, key=lambda point: point[2])
        deduped: List[TrajectoryPoint] = [traj_sorted[0]]
        for point in traj_sorted[1:]:
            if point[2] - deduped[-1][2] >= _MIN_SEGMENT_DT:
                deduped.append(point)
        traj_sorted = deduped
        if len(traj_sorted) < min_trajectory_length:
            continue

        total_distance = 0.0
        for index in range(1, len(traj_sorted)):
            segment_distance = _euclidean(
                (traj_sorted[index - 1][0], traj_sorted[index - 1][1]),
                (traj_sorted[index][0], traj_sorted[index][1]),
            )
            segment_delta_t = traj_sorted[index][2] - traj_sorted[index - 1][2]
            if segment_delta_t < _MIN_SEGMENT_DT:
                continue
            if segment_distance > _MAX_SINGLE_STEP_M:
                continue
            if (segment_distance / segment_delta_t) > _MAX_REASONABLE_SPEED_MS:
                continue
            total_distance += segment_distance

        active_time = traj_sorted[-1][2] - traj_sorted[0][2]
        avg_speed_kmh = (total_distance / active_time) * 3.6 if active_time > 1e-6 else 0.0

        speed_windows = [
            speed for speed in _compute_speed_windows(traj_sorted, window_sec=0.5)
            if speed <= _MAX_REASONABLE_SPEED_MS
        ]
        max_speed_kmh = (max(speed_windows) if speed_windows else 0.0) * 3.6

        stationary_threshold_ms = 1.0 / 3.6
        if speed_windows:
            stationary_ratio = sum(speed < stationary_threshold_ms for speed in speed_windows) / len(speed_windows)
        else:
            stationary_ratio = 1.0

        results.append(
            PlayerStats(
                track_id=track_id,
                total_distance_m=round(total_distance, 2),
                avg_speed_kmh=round(avg_speed_kmh, 2),
                max_speed_kmh=round(max_speed_kmh, 2),
                active_time_sec=round(active_time, 2),
                stationary_ratio=round(stationary_ratio, 4),
                zone_time_sec=_compute_zone_time(traj_sorted),
            )
        )

    results.sort(
        key=lambda stats: (
            stats.track_id.isdigit(),
            int(stats.track_id) if stats.track_id.isdigit() else 0,
            stats.track_id,
        )
    )
    return results


def compute_analytics(
    trajectories: TrajectoryMap,
    min_trajectory_length: int = 5,
    team_a_ids: set[str] | None = None,
    team_b_ids: set[str] | None = None,
) -> AnalyticsResult:
    player_stats = compute_player_stats(trajectories, min_trajectory_length)

    summary: Dict[str, float] = {
        "total_players": len(trajectories),
        "qualified_players": len(player_stats),
        "excluded_players": max(len(trajectories) - len(player_stats), 0),
        "min_trajectory_length": min_trajectory_length,
    }

    if player_stats:
        distances = [stats.total_distance_m for stats in player_stats]
        avg_speeds = [stats.avg_speed_kmh for stats in player_stats]
        max_speeds = [stats.max_speed_kmh for stats in player_stats]
        active_times = [stats.active_time_sec for stats in player_stats]

        summary["avg_distance_m"] = round(sum(distances) / len(distances), 2)
        summary["max_distance_m"] = round(max(distances), 2)
        summary["avg_speed_kmh"] = round(sum(avg_speeds) / len(avg_speeds), 2)
        summary["max_speed_kmh"] = round(max(max_speeds), 2)
        summary["avg_active_time_sec"] = round(sum(active_times) / len(active_times), 2)
        summary["avg_stationary_ratio"] = round(
            sum(stats.stationary_ratio for stats in player_stats) / len(player_stats),
            4,
        )

        zone_totals: Dict[str, float] = {}
        for stats in player_stats:
            for zone, seconds in stats.zone_time_sec.items():
                zone_totals[zone] = zone_totals.get(zone, 0.0) + seconds
        for zone, total_seconds in zone_totals.items():
            summary[f"zone_{zone}_total_sec"] = round(total_seconds, 2)
    else:
        summary["avg_distance_m"] = 0.0
        summary["max_distance_m"] = 0.0
        summary["avg_speed_kmh"] = 0.0
        summary["max_speed_kmh"] = 0.0
        summary["avg_active_time_sec"] = 0.0
        summary["avg_stationary_ratio"] = 0.0

    team_a_spacing = compute_team_spacing(trajectories, team_a_ids) if team_a_ids else 0.0
    team_b_spacing = compute_team_spacing(trajectories, team_b_ids) if team_b_ids else 0.0
    return AnalyticsResult(
        player_stats=player_stats,
        summary=summary,
        team_a_avg_spacing_m=team_a_spacing,
        team_b_avg_spacing_m=team_b_spacing,
    )
