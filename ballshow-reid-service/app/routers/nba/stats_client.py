"""NBA Stats API 客户端。"""

from __future__ import annotations

import asyncio
import logging
import time
from typing import Any

import httpx

from app.nba.rankings import (
    NBAStatsUnavailable, PlayerLeader, SpotlightsSnapshot, Standing,
    current_season, sync_time,
)

from .stats_support import (
    mock_players,
    parse_all_players,
    parse_league_leaders,
    parse_player_stats,
    parse_rookie_leaders,
    parse_roster,
    parse_standings,
)

logger = logging.getLogger(__name__)

NBA_STATS_BASE = "https://stats.nba.com/stats"
NBA_CDN_BASE = "https://cdn.nba.com/static/json"
NBA_STATS_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
    "Referer": "https://www.nba.com/",
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
    "Origin": "https://www.nba.com",
    "x-nba-stats-origin": "stats",
    "x-nba-stats-token": "true",
}

_cache: dict[str, tuple[Any, float]] = {}
_last_request_time = 0.0
_MIN_INTERVAL = 1.0


def _get_cache(key: str, ttl: int) -> Any:
    if key in _cache:
        value, ts = _cache[key]
        if time.time() - ts < ttl:
            return value
        del _cache[key]
    return None


def _set_cache(key: str, value: Any) -> None:
    _cache[key] = (value, time.time())


class NBAStatsClient:
    """带缓存和限流的 NBA Stats 客户端。"""

    def __init__(self, timeout: float = 15.0) -> None:
        self._timeout = timeout

    def ranking_updated_at(self, *keys: str) -> str:
        return sync_time(min(_cache[key][1] for key in keys))

    async def get_standings(self, season: str | None = None) -> list[Standing]:
        season = season or current_season()
        cache_key = f"standings:{season}"
        cached = _get_cache(cache_key, ttl=300)
        if cached is not None:
            return cached

        data = await self._request(
            f"{NBA_STATS_BASE}/leaguestandingsv3",
            {"Season": season, "LeagueID": "00", "SeasonType": "Regular Season"},
        )
        if data is None or not data.get("resultSets"):
            raise NBAStatsUnavailable("NBA 战绩数据源暂不可用")
        standings = parse_standings(data)
        _set_cache(cache_key, standings)
        return standings

    async def get_player_stats(self, player_id: int, season: str = "2025-26") -> dict:
        cache_key = f"player_stats:{player_id}:{season}"
        cached = _get_cache(cache_key, ttl=21600)
        if cached is not None:
            return cached

        data = await self._request(
            f"{NBA_STATS_BASE}/playerdashboardbyyearoveryear",
            {
                "PlayerID": str(player_id),
                "Season": season,
                "MeasureType": "Base",
                "PerMode": "PerGame",
                "LeagueID": "00",
            },
        )
        stats = parse_player_stats(data) if data is not None else {}
        _set_cache(cache_key, stats)
        return stats

    async def get_hot_players(self, season: str | None = None) -> list[PlayerLeader]:
        season = season or current_season()
        cache_key = f"hot_players:{season}"
        cached = _get_cache(cache_key, ttl=300)
        if cached is not None:
            return cached

        data = await self._request(
            f"{NBA_STATS_BASE}/leagueleaders",
            {
                "LeagueID": "00",
                "PerMode": "PerGame",
                "Scope": "S",
                "Season": season,
                "SeasonType": "Regular Season",
                "StatCategory": "PTS",
            },
        )
        if data is None or not data.get("resultSet"):
            raise NBAStatsUnavailable("NBA 得分榜数据源暂不可用")
        players = parse_league_leaders(data, limit=4)
        _set_cache(cache_key, players)
        return players

    async def get_top_rookies(self, season: str | None = None) -> list[PlayerLeader]:
        season = season or current_season()
        cache_key = f"top_rookies:{season}"
        cached = _get_cache(cache_key, ttl=300)
        if cached is not None:
            return cached

        data = await self._request(
            f"{NBA_STATS_BASE}/leaguedashplayerstats",
            {
                "College": "",
                "Conference": "",
                "Country": "",
                "DateFrom": "",
                "DateTo": "",
                "Division": "",
                "DraftPick": "",
                "DraftYear": "",
                "GameScope": "",
                "GameSegment": "",
                "Height": "",
                "LastNGames": "0",
                "LeagueID": "00",
                "Location": "",
                "MeasureType": "Base",
                "Month": "0",
                "OpponentTeamID": "0",
                "Outcome": "",
                "PORound": "0",
                "PaceAdjust": "N",
                "PerMode": "PerGame",
                "Period": "0",
                "PlayerExperience": "Rookie",
                "PlayerPosition": "",
                "PlusMinus": "N",
                "Rank": "N",
                "Season": season,
                "SeasonSegment": "",
                "SeasonType": "Regular Season",
                "ShotClockRange": "",
                "StarterBench": "",
                "TeamID": "0",
                "TwoWay": "0",
                "VsConference": "",
                "VsDivision": "",
                "Weight": "",
            },
        )
        if data is None or not data.get("resultSets"):
            raise NBAStatsUnavailable("NBA 新秀数据源暂不可用")
        players = parse_rookie_leaders(data, limit=4)
        _set_cache(cache_key, players)
        return players

    async def get_spotlights(self, season: str | None = None) -> SpotlightsSnapshot:
        season = season or current_season()
        hot_players, top_rookies = await asyncio.gather(
            self.get_hot_players(season),
            self.get_top_rookies(season),
        )
        return {
            "hot_players": hot_players, "top_rookies": top_rookies, "season": season,
            "updated_at": self.ranking_updated_at(f"hot_players:{season}", f"top_rookies:{season}"),
        }

    async def search_player(self, name: str) -> list[dict]:
        all_players = await self._get_all_players()
        name_lower = name.lower()
        return [player for player in all_players if name_lower in player.get("name", "").lower()][:20]

    async def get_team_roster(self, team_id: int, season: str = "2025-26") -> list[dict]:
        cache_key = f"roster:{team_id}:{season}"
        cached = _get_cache(cache_key, ttl=86400)
        if cached is not None:
            return cached

        data = await self._request(
            f"{NBA_STATS_BASE}/commonteamroster",
            {"TeamID": str(team_id), "Season": season},
        )
        roster = parse_roster(data) if data is not None else []
        _set_cache(cache_key, roster)
        return roster

    async def get_highlights(self) -> list[dict]:
        cache_key = "highlights:today"
        cached = _get_cache(cache_key, ttl=1800)
        if cached is not None:
            return cached

        try:
            async with httpx.AsyncClient(timeout=self._timeout) as client:
                resp = await client.get(
                    f"{NBA_CDN_BASE}/liveData/scoreboard/todaysScoreboard_00.json",
                    headers={"User-Agent": "BallShow/1.0"},
                )
                if resp.status_code != 200:
                    return []
                data = resp.json()
        except Exception:
            return []

        highlights = []
        for game in data.get("scoreboard", {}).get("games", []):
            if game.get("gameStatus", 1) != 3:
                continue
            game_id = game.get("gameId", "")
            home = game.get("homeTeam", {}).get("teamName", "")
            away = game.get("awayTeam", {}).get("teamName", "")
            highlights.append(
                {
                    "game_id": game_id,
                    "title": f"{away} vs {home} 精彩回放",
                    "replay_url": f"https://www.nba.com/game/{game_id}",
                    "home_score": game.get("homeTeam", {}).get("score", 0),
                    "away_score": game.get("awayTeam", {}).get("score", 0),
                }
            )

        _set_cache(cache_key, highlights)
        return highlights

    async def _request(self, url: str, params: dict) -> dict | None:
        global _last_request_time
        now = time.time()
        wait = _MIN_INTERVAL - (now - _last_request_time)
        if wait > 0:
            await asyncio.sleep(wait)
        _last_request_time = time.time()

        try:
            async with httpx.AsyncClient(timeout=self._timeout) as client:
                response = await client.get(url, params=params, headers=NBA_STATS_HEADERS)
                if response.status_code != 200:
                    logger.warning("NBA Stats API %s returned %s", url, response.status_code)
                    return None
                return response.json()
        except Exception as exc:
            logger.warning("NBA Stats API request failed %s: %s", url, exc)
            return None

    async def _get_all_players(self) -> list[dict]:
        cache_key = "all_players:2025-26"
        cached = _get_cache(cache_key, ttl=86400)
        if cached is not None:
            return cached

        data = await self._request(
            f"{NBA_STATS_BASE}/commonallplayers",
            {"IsOnlyCurrentSeason": "1", "LeagueID": "00", "Season": "2025-26"},
        )
        players = parse_all_players(data) if data is not None else mock_players()
        _set_cache(cache_key, players)
        return players
