"""NBA 路由聚合出口。"""

from __future__ import annotations

from fastapi import APIRouter

from .boxscore import router as boxscore_router
from .schedule import _parse_schedule_league_date, _parse_scoreboard, router as schedule_router
from .stats_client import NBAStatsClient
from .stats_routes import router as stats_router
from app.nba.teams import CN_TO_ID, TEAM_CN, TEAM_ID

router = APIRouter(prefix="/nba", tags=["nba"])
router.include_router(schedule_router)
router.include_router(boxscore_router)
router.include_router(stats_router)

__all__ = [
    "CN_TO_ID",
    "NBAStatsClient",
    "TEAM_CN",
    "TEAM_ID",
    "_parse_schedule_league_date",
    "_parse_scoreboard",
    "router",
]
