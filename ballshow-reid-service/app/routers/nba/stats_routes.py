"""NBA stats 相关路由。"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException
from app.nba.rankings import NBAStatsUnavailable, SpotlightsSnapshot, StandingsSnapshot, current_season

from .stats_client import NBAStatsClient

router = APIRouter()
_stats_client = NBAStatsClient()


@router.get("/standings")
async def get_standings(season: str | None = None) -> StandingsSnapshot:
    season = season or current_season()
    try:
        standings = await _stats_client.get_standings(season)
    except NBAStatsUnavailable as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    east = sorted((team for team in standings if team.get("conference") == "East"), key=lambda item: item.get("rank", 99))
    west = sorted((team for team in standings if team.get("conference") == "West"), key=lambda item: item.get("rank", 99))
    return {
        "east": east[:15], "west": west[:15], "season": season,
        "updated_at": _stats_client.ranking_updated_at(f"standings:{season}"),
    }


@router.get("/spotlights")
async def get_spotlights(season: str | None = None) -> SpotlightsSnapshot:
    try:
        return await _stats_client.get_spotlights(season)
    except NBAStatsUnavailable as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.get("/player/search")
async def search_player(name: str) -> dict:
    if not name or len(name) < 2:
        raise HTTPException(status_code=400, detail="搜索关键词至少 2 个字符")
    players = await _stats_client.search_player(name)
    return {"keyword": name, "count": len(players), "players": players}


@router.get("/player/{player_id}/stats")
async def get_player_stats(player_id: int, season: str = "2025-26") -> dict:
    stats = await _stats_client.get_player_stats(player_id, season)
    if not stats:
        raise HTTPException(status_code=404, detail="未找到该球员数据")
    return {"season": season, "stats": stats}


@router.get("/player/compare")
async def compare_players(player_ids: str, season: str = "2025-26") -> dict:
    ids = [int(value.strip()) for value in player_ids.split(",") if value.strip().isdigit()]
    if len(ids) < 2 or len(ids) > 5:
        raise HTTPException(status_code=400, detail="请提供 2-5 个球员 ID")

    players = []
    for player_id in ids:
        stats = await _stats_client.get_player_stats(player_id, season)
        if stats:
            players.append(stats)
    return {"season": season, "count": len(players), "players": players}


@router.get("/team/{team_id}/roster")
async def get_team_roster(team_id: int, season: str = "2025-26") -> dict:
    roster = await _stats_client.get_team_roster(team_id, season)
    return {"team_id": team_id, "season": season, "count": len(roster), "roster": roster}


@router.get("/highlights")
async def get_highlights() -> dict:
    highlights = await _stats_client.get_highlights()
    return {"count": len(highlights), "highlights": highlights}
