"""ESPN NBA 赛程备用源。"""

from __future__ import annotations

import logging
from collections.abc import Mapping, Sequence
from datetime import datetime, timedelta, timezone

import httpx

from app.nba.teams import TEAM_CN, TEAM_ID
from app.routers.nba.schedule_support import NBA_CDN_HEADERS

logger = logging.getLogger(__name__)

ESPN_SCOREBOARD_URL = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard"
REQUEST_TIMEOUT = 15.0
BJT = timezone(timedelta(hours=8))


def _as_mapping(value: object) -> Mapping[str, object]:
    return value if isinstance(value, Mapping) else {}


def _as_sequence(value: object) -> Sequence[object]:
    return value if isinstance(value, list) else ()


def _as_text(value: object) -> str:
    return value.strip() if isinstance(value, str) else ""


def _as_int(value: object) -> int | None:
    try:
        return int(str(value))
    except (TypeError, ValueError):
        return None


def _to_espn_date(date_str: str) -> str:
    return datetime.strptime(date_str, "%Y-%m-%d").strftime("%Y%m%d")


def _utc_to_bjt_time(utc_str: str) -> str:
    if not utc_str:
        return ""
    try:
        dt = datetime.fromisoformat(utc_str.replace("Z", "+00:00"))
    except ValueError:
        return ""
    return dt.astimezone(BJT).strftime("%H:%M")


def _find_competitor(competitors: Sequence[object], home_away: str) -> Mapping[str, object]:
    for item in competitors:
        competitor = _as_mapping(item)
        if _as_text(competitor.get("homeAway")) == home_away:
            return competitor
    return {}


def _team_name(competitor: Mapping[str, object]) -> str:
    team = _as_mapping(competitor.get("team"))
    name = _as_text(team.get("name")) or _as_text(team.get("shortDisplayName"))
    return TEAM_CN.get(name, name or "TBD")


def _team_id(competitor: Mapping[str, object]) -> int:
    team = _as_mapping(competitor.get("team"))
    name = _as_text(team.get("name")) or _as_text(team.get("shortDisplayName"))
    return TEAM_ID.get(name, 0)


def _status(status_root: Mapping[str, object]) -> str:
    status_type = _as_mapping(status_root.get("type"))
    if status_type.get("completed") is True:
        return "finished"
    state = _as_text(status_type.get("state")).lower()
    if state == "in":
        return "live"
    if state == "post":
        return "finished"
    return "scheduled"


def _game_time(status: str, game_time_utc: str, status_root: Mapping[str, object]) -> str:
    if status == "finished":
        return "已结束"
    if status == "live":
        period = _as_int(status_root.get("period")) or 0
        clock = _as_text(status_root.get("displayClock"))
        return f"Q{period} {clock}" if period and clock else "进行中"
    return _utc_to_bjt_time(game_time_utc) or "待定"


def parse_espn_scoreboard(data: Mapping[str, object]) -> list[dict[str, object]]:
    matches: list[dict[str, object]] = []
    for event_item in _as_sequence(data.get("events")):
        event = _as_mapping(event_item)
        competitions = _as_sequence(event.get("competitions"))
        competition = _as_mapping(competitions[0]) if competitions else {}
        competitors = _as_sequence(competition.get("competitors"))
        home = _find_competitor(competitors, "home")
        away = _find_competitor(competitors, "away")
        if not home or not away:
            continue

        status_root = _as_mapping(competition.get("status") or event.get("status"))
        status = _status(status_root)
        game_time_utc = _as_text(competition.get("date")) or _as_text(event.get("date"))
        event_id = _as_text(event.get("id")) or _as_text(competition.get("id"))
        if not event_id:
            continue

        matches.append(
            {
                "gameId": f"ESPN{event_id}",
                "homeTeam": _team_name(home),
                "awayTeam": _team_name(away),
                "homeTeamId": _team_id(home),
                "awayTeamId": _team_id(away),
                "homeScore": _as_int(home.get("score")) if status != "scheduled" else None,
                "awayScore": _as_int(away.get("score")) if status != "scheduled" else None,
                "gameTime": _game_time(status, game_time_utc, status_root),
                "gameTimeUTC": game_time_utc or None,
                "status": status,
            }
        )
    return matches


async def fetch_espn_schedule_by_date(date_str: str) -> list[dict[str, object]] | None:
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            response = await client.get(
                ESPN_SCOREBOARD_URL,
                params={"dates": _to_espn_date(date_str)},
                headers=NBA_CDN_HEADERS,
            )
        if response.status_code != 200:
            logger.warning("ESPN NBA scoreboard returned status=%s for date=%s", response.status_code, date_str)
            return None
        payload: object = response.json()
        if not isinstance(payload, Mapping):
            return []
        return parse_espn_scoreboard(payload)
    except Exception as exc:
        logger.warning("ESPN NBA scoreboard request failed for date=%s: %s", date_str, exc)
        return None
