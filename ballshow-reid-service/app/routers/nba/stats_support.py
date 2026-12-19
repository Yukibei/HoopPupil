"""NBA Stats 响应解析。"""

from __future__ import annotations

from app.nba.rankings import PlayerLeader, Standing
from .stats_mock_data import mock_players


def _format_last10(raw: dict) -> str:
    recent = raw.get("L10")
    if recent:
        return str(recent)
    wins = raw.get("L10Wins")
    losses = raw.get("L10Losses")
    if wins is None and losses is None:
        return "--"
    return f"{wins or 0}-{losses or 0}"


def parse_standings(data: dict) -> list[Standing]:
    result_sets = data.get("resultSets", [])
    if not result_sets:
        return []
    headers = result_sets[0].get("headers", [])
    rows = result_sets[0].get("rowSet", [])
    standings: list[Standing] = []
    for row in rows:
        raw = dict(zip(headers, row))
        standings.append(
            {
                "team_id": raw.get("TeamID"),
                "team_city": raw.get("TeamCity", ""),
                "team_name": raw.get("TeamName", ""),
                "conference": raw.get("Conference", ""),
                "rank": raw.get("PlayoffRank", 0),
                "wins": raw.get("WINS", 0),
                "losses": raw.get("LOSSES", 0),
                "win_pct": raw.get("WinPCT", 0.0),
                "streak": raw.get("strCurrentStreak", ""),
                "last10": _format_last10(raw),
            }
        )
    return standings


def parse_league_leaders(data: dict, limit: int = 4) -> list[PlayerLeader]:
    result_set = data.get("resultSet", {})
    headers = result_set.get("headers", [])
    rows = result_set.get("rowSet", [])
    pts_index = headers.index("PTS") if "PTS" in headers else None
    if pts_index is not None:
        rows = sorted(rows, key=lambda row: float(row[pts_index] or 0), reverse=True)
    leaders: list[PlayerLeader] = []
    for row in rows[:limit]:
        raw = dict(zip(headers, row))
        leaders.append(
            {
                "player_id": raw.get("PLAYER_ID"),
                "player_name": raw.get("PLAYER", ""),
                "team_abbr": raw.get("TEAM", ""),
                "pts": raw.get("PTS", 0.0),
                "reb": raw.get("REB", 0.0),
                "ast": raw.get("AST", 0.0),
            }
        )
    return leaders


def parse_rookie_leaders(data: dict, limit: int = 4) -> list[PlayerLeader]:
    result_sets = data.get("resultSets", [])
    if not result_sets:
        return []
    headers = result_sets[0].get("headers", [])
    rows = result_sets[0].get("rowSet", [])
    pts_index = headers.index("PTS") if "PTS" in headers else None
    if pts_index is not None:
        rows = sorted(rows, key=lambda row: float(row[pts_index] or 0), reverse=True)
    leaders: list[PlayerLeader] = []
    for row in rows[:limit]:
        raw = dict(zip(headers, row))
        leaders.append(
            {
                "player_id": raw.get("PLAYER_ID"),
                "player_name": raw.get("PLAYER_NAME", ""),
                "team_abbr": raw.get("TEAM_ABBREVIATION", ""),
                "pts": raw.get("PTS", 0.0),
                "reb": raw.get("REB", 0.0),
                "ast": raw.get("AST", 0.0),
            }
        )
    return leaders


def parse_player_stats(data: dict) -> dict:
    result_sets = data.get("resultSets", [])
    for result_set in result_sets:
        if result_set.get("name") != "OverallPlayerDashboard":
            continue
        headers = result_set.get("headers", [])
        rows = result_set.get("rowSet", [])
        if not rows:
            return {}
        raw = dict(zip(headers, rows[0]))
        return {
            "player_id": raw.get("PLAYER_ID"),
            "player_name": raw.get("PLAYER_NAME", ""),
            "gp": raw.get("GP", 0),
            "min": raw.get("MIN", 0.0),
            "pts": raw.get("PTS", 0.0),
            "reb": raw.get("REB", 0.0),
            "ast": raw.get("AST", 0.0),
            "stl": raw.get("STL", 0.0),
            "blk": raw.get("BLK", 0.0),
            "fg_pct": raw.get("FG_PCT", 0.0),
            "fg3_pct": raw.get("FG3_PCT", 0.0),
            "ft_pct": raw.get("FT_PCT", 0.0),
            "tov": raw.get("TOV", 0.0),
            "plus_minus": raw.get("PLUS_MINUS", 0.0),
        }
    return {}


def parse_all_players(data: dict) -> list[dict]:
    result_sets = data.get("resultSets", [])
    if not result_sets:
        return []
    headers = result_sets[0].get("headers", [])
    rows = result_sets[0].get("rowSet", [])
    return [
        {
            "player_id": player.get("PERSON_ID"),
            "name": player.get("DISPLAY_FIRST_LAST", ""),
            "team_id": player.get("TEAM_ID"),
            "team_abbr": player.get("TEAM_ABBREVIATION", ""),
        }
        for player in (dict(zip(headers, row)) for row in rows)
    ]


def parse_roster(data: dict) -> list[dict]:
    result_sets = data.get("resultSets", [])
    if not result_sets:
        return []
    headers = result_sets[0].get("headers", [])
    rows = result_sets[0].get("rowSet", [])
    roster = []
    for row in rows:
        raw = dict(zip(headers, row))
        roster.append(
            {
                "player_id": raw.get("PLAYER_ID"),
                "player": raw.get("PLAYER", ""),
                "num": raw.get("NUM", ""),
                "position": raw.get("POSITION", ""),
                "height": raw.get("HEIGHT", ""),
                "weight": raw.get("WEIGHT", ""),
                "age": raw.get("AGE", 0),
                "exp": raw.get("EXP", ""),
                "school": raw.get("SCHOOL", ""),
            }
        )
    return roster

