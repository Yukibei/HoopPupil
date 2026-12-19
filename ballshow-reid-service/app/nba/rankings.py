"""首页榜单的真实数据契约与赛季边界。"""

from datetime import date, datetime, timezone
from typing import TypedDict


class NBAStatsUnavailable(RuntimeError):
    pass


class Standing(TypedDict):
    team_id: int
    team_city: str
    team_name: str
    conference: str
    rank: int
    wins: int
    losses: int
    win_pct: float
    streak: str
    last10: str


class PlayerLeader(TypedDict):
    player_id: int
    player_name: str
    team_abbr: str
    pts: float
    reb: float
    ast: float


class StandingsSnapshot(TypedDict):
    season: str
    east: list[Standing]
    west: list[Standing]
    updated_at: str


class SpotlightsSnapshot(TypedDict):
    season: str
    hot_players: list[PlayerLeader]
    top_rookies: list[PlayerLeader]
    updated_at: str


def current_season() -> str:
    today = date.today()
    start = today.year if today.month >= 10 else today.year - 1
    return f"{start}-{str(start + 1)[-2:]}"


def sync_time(timestamp: float) -> str:
    return datetime.fromtimestamp(timestamp, tz=timezone.utc).isoformat()
