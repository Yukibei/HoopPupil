"""NBA 赛程路由与解析。"""

from __future__ import annotations

import logging
import random
import time
from datetime import datetime, timedelta, timezone
from typing import Optional

import httpx
from fastapi import APIRouter
from pydantic import BaseModel

from app.nba.teams import TEAM_CN, TEAM_ID
from app.routers.nba.espn_schedule import fetch_espn_schedule_by_date
from app.routers.nba.schedule_support import NBA_CDN_HEADERS, is_schedule_date

logger = logging.getLogger(__name__)

NBA_SCOREBOARD_URL = "https://cdn.nba.com/static/json/liveData/scoreboard/todaysScoreboard_00.json"
NBA_STATS_SCOREBOARD_URL = "https://stats.nba.com/stats/scoreboardv3?GameDate={date}&LeagueID=00"
NBA_SCHEDULE_LEAGUE_URL = "https://cdn.nba.com/static/json/staticData/scheduleLeagueV2.json"
CACHE_TTL = 300
DATE_CACHE_TTL = 3600
BJT = timezone(timedelta(hours=8))

router = APIRouter()
_cache: dict[str, object] = {"data": None, "ts": 0.0}
_date_cache: dict[str, tuple[list[dict], float]] = {}


class NBAMatch(BaseModel):
    gameId: str
    homeTeam: str
    awayTeam: str
    homeTeamId: int = 0
    awayTeamId: int = 0
    homeScore: Optional[int] = None
    awayScore: Optional[int] = None
    gameTime: str
    gameTimeUTC: Optional[str] = None
    status: str


def _translate_team(name: str) -> str:
    return TEAM_CN.get(name, name)


def _utc_to_bjt(utc_str: str) -> str:
    try:
        dt = datetime.fromisoformat(utc_str.replace("Z", "+00:00"))
        return dt.astimezone(BJT).strftime("%H:%M")
    except Exception:
        return utc_str


def _parse_scoreboard(data: dict) -> list[dict]:
    games = data.get("scoreboard", {}).get("games", [])
    result: list[dict] = []
    for game in games:
        raw_status = game.get("gameStatus", 1)
        if raw_status == 3:
            status = "finished"
        elif raw_status == 2:
            status = "live"
        else:
            status = "scheduled"

        home = game.get("homeTeam", {})
        away = game.get("awayTeam", {})
        game_time_utc = game.get("gameTimeUTC", "") or None
        game_time = _utc_to_bjt(game_time_utc or "")

        if status == "live":
            period = game.get("period", 0)
            clock = game.get("gameClock", "")
            game_time = f"Q{period} {clock}" if period else "进行中"
        elif status == "finished":
            game_time = "已结束"
        elif not game_time:
            game_time = "待定"

        result.append(
            {
                "gameId": game.get("gameId", ""),
                "homeTeam": _translate_team(home.get("teamName", "")),
                "awayTeam": _translate_team(away.get("teamName", "")),
                "homeTeamId": home.get("teamId", 0),
                "awayTeamId": away.get("teamId", 0),
                "homeScore": home.get("score", 0) if status != "scheduled" else None,
                "awayScore": away.get("score", 0) if status != "scheduled" else None,
                "gameTime": game_time,
                "gameTimeUTC": game_time_utc,
                "status": status,
            }
        )
    return result


def _parse_schedule_league_date(data: dict, date_str: str) -> list[dict]:
    game_dates = data.get("leagueSchedule", {}).get("gameDates", [])
    target_entry = next((item for item in game_dates if is_schedule_date(item.get("gameDate"), date_str)), None)
    if target_entry is None:
        return []

    result: list[dict] = []
    for game in target_entry.get("games", []):
        raw_status = game.get("gameStatus", 1)
        if raw_status == 3:
            status = "finished"
        elif raw_status == 2:
            status = "live"
        else:
            status = "scheduled"

        home = game.get("homeTeam", {})
        away = game.get("awayTeam", {})
        game_time_utc = game.get("gameDateTimeUTC", "") or game.get("gameTimeUTC", "") or None
        game_time = _utc_to_bjt(game_time_utc or "")

        if status == "live":
            period = game.get("period", 0)
            clock = game.get("gameClock", "")
            game_time = f"Q{period} {clock}" if period else "进行中"
        elif status == "finished":
            game_time = "已结束"
        elif not game_time:
            game_time = "待定"

        result.append(
            {
                "gameId": game.get("gameId", ""),
                "homeTeam": _translate_team(home.get("teamName", "")),
                "awayTeam": _translate_team(away.get("teamName", "")),
                "homeTeamId": home.get("teamId", 0),
                "awayTeamId": away.get("teamId", 0),
                "homeScore": home.get("score", 0) if status != "scheduled" else None,
                "awayScore": away.get("score", 0) if status != "scheduled" else None,
                "gameTime": game_time,
                "gameTimeUTC": game_time_utc,
                "status": status,
            }
        )
    return result


async def _fetch_schedule_league_by_date(date_str: str) -> list[dict] | None:
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(NBA_SCHEDULE_LEAGUE_URL, headers=NBA_CDN_HEADERS)
        if response.status_code != 200:
            logger.warning("NBA scheduleLeagueV2 returned status=%s for date=%s", response.status_code, date_str)
            return None
        return _parse_schedule_league_date(response.json(), date_str)
    except Exception as exc:
        logger.warning("NBA scheduleLeagueV2 request failed for date=%s: %s", date_str, exc)
        return None


async def _fetch_from_nba() -> list[dict] | None:
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(NBA_SCOREBOARD_URL, headers=NBA_CDN_HEADERS)
        if response.status_code == 200:
            return _parse_scoreboard(response.json())
        logger.warning("NBA CDN returned status %s", response.status_code)
    except Exception as exc:
        logger.warning("NBA CDN request failed: %s", exc)
    return None


async def _fetch_schedule_candidates_by_date(date_str: str) -> list[dict] | None:
    schedule_result = await _fetch_schedule_league_by_date(date_str)
    if schedule_result:
        return schedule_result
    espn_result = await fetch_espn_schedule_by_date(date_str)
    return espn_result if espn_result is not None else schedule_result


async def _fetch_by_date(date_str: str) -> list[dict] | None:
    headers = {
        "User-Agent": "BallShow/1.0",
        "Referer": "https://www.nba.com/",
        "Accept": "application/json",
    }
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(NBA_STATS_SCOREBOARD_URL.format(date=date_str), headers=headers)
        if response.status_code != 200:
            logger.warning("NBA Stats scoreboard returned status=%s for date=%s", response.status_code, date_str)
            return await _fetch_schedule_candidates_by_date(date_str)
        result = _parse_scoreboard(response.json())
        if result:
            return result
        logger.info("NBA Stats scoreboard empty for date=%s, fallback schedule sources", date_str)
        fallback_result = await _fetch_schedule_candidates_by_date(date_str)
        return fallback_result if fallback_result is not None else result
    except Exception as exc:
        logger.warning("NBA Stats scoreboard request failed for date=%s: %s", date_str, exc)
        return await _fetch_schedule_candidates_by_date(date_str)


def _to_utc_iso(dt_bjt: datetime) -> str:
    return dt_bjt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def _mock_schedule() -> list[dict]:
    pairs = [
        ("Lakers", "Warriors"),
        ("Celtics", "Nets"),
        ("Heat", "Bucks"),
        ("76ers", "Knicks"),
        ("Nuggets", "Clippers"),
        ("Suns", "Mavericks"),
        ("Grizzlies", "Kings"),
        ("Cavaliers", "Pacers"),
        ("Thunder", "Rockets"),
    ]
    random.shuffle(pairs)
    count = random.randint(4, 7)
    now = datetime.now(BJT)
    matches: list[dict] = []

    for index, (home_en, away_en) in enumerate(pairs[:count]):
        if index % 3 == 0:
            status = "finished"
            home_score = random.randint(98, 125)
            away_score = random.randint(95, 120)
            game_time = "已结束"
            utc_time = _to_utc_iso(now - timedelta(hours=index + 1))
        elif index % 3 == 1:
            status = "live"
            home_score = random.randint(65, 105)
            away_score = random.randint(60, 100)
            game_time = f"Q{random.randint(2, 4)} {random.randint(0, 11)}:{random.randint(0, 59):02d}"
            utc_time = _to_utc_iso(now - timedelta(minutes=20 + index * 5))
        else:
            status = "scheduled"
            home_score = None
            away_score = None
            scheduled_bjt = (now + timedelta(hours=index + 1)).replace(
                minute=random.choice([0, 30]),
                second=0,
                microsecond=0,
            )
            game_time = scheduled_bjt.strftime("%H:%M")
            utc_time = _to_utc_iso(scheduled_bjt)

        matches.append(
            {
                "gameId": f"MOCK{now:%m%d}{index:02d}",
                "homeTeam": TEAM_CN.get(home_en, home_en),
                "awayTeam": TEAM_CN.get(away_en, away_en),
                "homeTeamId": TEAM_ID.get(home_en, 0),
                "awayTeamId": TEAM_ID.get(away_en, 0),
                "homeScore": home_score,
                "awayScore": away_score,
                "gameTime": game_time,
                "gameTimeUTC": utc_time,
                "status": status,
            }
        )
    return matches


@router.get("/schedule", response_model=list[NBAMatch])
async def get_nba_schedule(date: Optional[str] = None) -> list[dict]:
    now = time.time()
    if date:
        cached = _date_cache.get(date)
        if cached and now - cached[1] < DATE_CACHE_TTL:
            return cached[0]
        result = await _fetch_by_date(date)
        if result is not None:
            _date_cache[date] = (result, now)
            logger.info("Refreshed NBA schedule for %s with %d games", date, len(result))
            return result
        return cached[0] if cached else []

    if _cache["data"] is not None and now - float(_cache["ts"]) < CACHE_TTL:
        return _cache["data"]  # type: ignore[return-value]

    result = await _fetch_from_nba()
    if result is not None and result:
        _cache["data"] = result
        _cache["ts"] = now
        logger.info("Refreshed today's NBA schedule with %d games", len(result))
        return result
    today_result = await _fetch_schedule_candidates_by_date(datetime.now(BJT).strftime("%Y-%m-%d"))
    if today_result is not None:
        _cache["data"] = today_result
        _cache["ts"] = now
        logger.info("Refreshed today's NBA schedule from fallback sources with %d games", len(today_result))
        return today_result

    logger.info("Using mock NBA schedule fallback")
    return _mock_schedule()
