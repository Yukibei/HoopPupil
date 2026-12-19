"""NBA boxscore 路由。"""

from __future__ import annotations

import json
import logging
import time
from pathlib import Path

import httpx
from fastapi import APIRouter

from .schedule_support import NBA_CDN_HEADERS

logger = logging.getLogger(__name__)

NBA_BOXSCORE_URL = "https://cdn.nba.com/static/json/liveData/boxscore/boxscore_{game_id}.json"
BOXSCORE_CACHE_TTL = 30

router = APIRouter()
_boxscore_cache: dict[str, tuple[list[dict], float]] = {}
_player_names_zh: dict[str, str] = {}


def _load_player_names_zh() -> dict[str, str]:
    if _player_names_zh:
        return _player_names_zh
    try:
        path = Path(__file__).resolve().parents[2] / "data" / "player_names_zh.json"
        if path.exists():
            _player_names_zh.update(json.loads(path.read_text(encoding="utf-8")))
    except Exception as exc:
        logger.warning("Failed to load player_names_zh.json: %s", exc)
    return _player_names_zh


def _parse_iso_minutes(iso_duration: str) -> str:
    if not iso_duration or "PT" not in iso_duration:
        return "0:00"
    try:
        payload = iso_duration.replace("PT", "").replace("S", "")
        if "M" in payload:
            minutes, seconds = payload.split("M", 1)
            minute_value = int(float(minutes) if minutes else 0)
            second_value = round(float(seconds)) if seconds else 0
            return f"{minute_value}:{second_value:02d}"
    except Exception:
        pass
    return "0:00"


def _is_player_active(player: dict, stats: dict) -> bool:
    played = str(player.get("played", "")).strip()
    if played == "1":
        return True
    return any(
        int(float(stats.get(key) or 0)) > 0
        for key in ("points", "reboundsTotal", "assists", "steals", "blocks")
    )


async def _fetch_boxscore_from_cdn(game_id: str) -> list[dict]:
    normalized = "".join(character for character in (game_id or "").strip() if character.isdigit())[:10]
    if len(normalized) < 10:
        return []

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                NBA_BOXSCORE_URL.format(game_id=normalized),
                headers=NBA_CDN_HEADERS,
            )
        if response.status_code != 200:
            logger.warning("NBA boxscore returned status=%s for gameId=%s", response.status_code, game_id)
            return []

        game_node = response.json().get("game", {})
        if not game_node:
            return []

        names_zh = _load_player_names_zh()
        players: list[dict] = []
        for side in ("homeTeam", "awayTeam"):
            team = game_node.get(side, {})
            for player in team.get("players", []):
                stats = player.get("statistics", {})
                if not _is_player_active(player, stats):
                    continue
                player_id = str(player.get("personId", 0))
                name_en = player.get("name", "")
                players.append(
                    {
                        "playerId": player_id,
                        "playerName": name_en,
                        "playerNameZh": names_zh.get(player_id, name_en),
                        "teamId": team.get("teamId", 0),
                        "teamAbbr": team.get("teamTricode", ""),
                        "min": _parse_iso_minutes(stats.get("minutesCalculated", "") or stats.get("minutes", "")),
                        "pts": int(stats.get("points", 0)),
                        "reb": int(stats.get("reboundsTotal", 0)),
                        "ast": int(stats.get("assists", 0)),
                        "stl": int(stats.get("steals", 0)),
                        "blk": int(stats.get("blocks", 0)),
                    }
                )
        return players
    except Exception as exc:
        logger.warning("NBA boxscore request failed for gameId=%s: %s", game_id, exc)
        return []


def _mock_boxscore(game_id: str) -> list[dict]:
    mock_players = [
        ("勒布朗·詹姆斯", 1610612747, "LAL", 28, 8, 10),
        ("安东尼·戴维斯", 1610612747, "LAL", 25, 12, 3),
        ("斯蒂芬·库里", 1610612744, "GSW", 32, 5, 8),
        ("克莱·汤普森", 1610612744, "GSW", 22, 3, 2),
    ]
    return [
        {
            "playerId": f"MOCK{abs(hash((game_id, name))) % 100000}",
            "playerName": name,
            "playerNameZh": name,
            "teamId": team_id,
            "teamAbbr": team_abbr,
            "min": "32:15",
            "pts": pts,
            "reb": reb,
            "ast": ast,
            "stl": 1,
            "blk": 0,
        }
        for name, team_id, team_abbr, pts, reb, ast in mock_players
    ]


@router.get("/boxscore/{game_id}")
async def get_nba_boxscore(game_id: str) -> dict:
    now = time.time()
    cached = _boxscore_cache.get(game_id)
    if cached and now - cached[1] < BOXSCORE_CACHE_TTL:
        return {"gameId": game_id, "players": cached[0], "isMock": "MOCK" in game_id.upper()}

    players = await _fetch_boxscore_from_cdn(game_id)
    is_mock = False
    if not players and ("MOCK" in game_id.upper() or not game_id.isdigit()):
        players = _mock_boxscore(game_id)
        is_mock = True

    _boxscore_cache[game_id] = (players, now)
    return {"gameId": game_id, "players": players, "isMock": is_mock}
