"""NBA 路由兼容门面。"""

from __future__ import annotations

from app.routers.nba import router
from app.routers.nba.espn_schedule import parse_espn_scoreboard
from app.routers.nba.schedule import _parse_schedule_league_date, _parse_scoreboard

__all__ = ["_parse_schedule_league_date", "_parse_scoreboard", "parse_espn_scoreboard", "router"]
