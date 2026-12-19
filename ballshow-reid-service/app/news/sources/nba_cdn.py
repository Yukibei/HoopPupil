"""NBA CDN 数据源。"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone

import httpx

from app.nba.teams import TEAM_CN
from app.news.models import NewsItem
from app.news.sources.base import NewsSource
from app.routers.nba.schedule_support import NBA_CDN_HEADERS

logger = logging.getLogger(__name__)

CDN_SCOREBOARD_URL = "https://cdn.nba.com/static/json/liveData/scoreboard/todaysScoreboard_00.json"
REQUEST_TIMEOUT = 10.0
BJT = timezone(timedelta(hours=8))


def _team_cn(team: dict) -> str:
    team_name = team.get("teamName", "")
    team_tricode = team.get("teamTricode", "")
    return TEAM_CN.get(team_name, team_tricode or team_name or "未知球队")


def _publish_time(utc_str: str) -> tuple[str, str]:
    if not utc_str:
        now = datetime.now(BJT)
        return now.isoformat(), ""

    utc_dt = datetime.fromisoformat(utc_str.replace("Z", "+00:00"))
    bjt_dt = utc_dt.astimezone(BJT)
    return bjt_dt.isoformat(), bjt_dt.strftime("%m-%d %H:%M")


def _game_to_news(game: dict) -> NewsItem | None:
    try:
        home = game.get("homeTeam", {})
        away = game.get("awayTeam", {})
        home_cn = _team_cn(home)
        away_cn = _team_cn(away)
        game_id = game.get("gameId", "")
        status_text = game.get("gameStatusText", "").strip()
        publish_time, time_str = _publish_time(game.get("gameTimeUTC", ""))
        game_status = game.get("gameStatus", 1)
        home_score = home.get("score", 0)
        away_score = away.get("score", 0)

        if game_status == 3:
            title = f"【战报】{away_cn} {away_score}-{home_score} {home_cn}"
            content = f"{time_str} {away_cn}客场挑战{home_cn}，最终比分 {away_score}:{home_score}。{status_text}"
            news_type = "result"
            match_info = f"{away_cn} {away_score}-{home_score} {home_cn}"
        elif game_status == 2:
            title = f"【直播】{away_cn} {away_score}-{home_score} {home_cn} ({status_text})"
            content = f"比赛进行中，{away_cn} vs {home_cn}，当前比分 {away_score}:{home_score}。"
            news_type = "result"
            match_info = f"{away_cn} {away_score}-{home_score} {home_cn}"
        else:
            title = f"【预告】{away_cn} vs {home_cn}"
            if time_str:
                title = f"{title} {time_str}"
                content = f"{away_cn}将于{time_str}客场对阵{home_cn}。"
            else:
                content = f"{away_cn}即将客场对阵{home_cn}。"
            news_type = "preview"
            match_info = f"{away_cn} vs {home_cn}"

        away_id = away.get("teamId", 0)
        cover_img = f"https://cdn.nba.com/logos/nba/{away_id}/global/L/logo.png" if away_id else ""

        return NewsItem(
            id=f"nba:{game_id}",
            title=title,
            content=content,
            cover_img=cover_img,
            news_type=news_type,
            source="nba_cdn",
            team_name=home_cn,
            match_info=match_info,
            publish_time=publish_time,
            url=f"https://www.nba.com/game/{game_id}",
        )
    except Exception:
        logger.debug("解析 NBA 比赛资讯失败", exc_info=True)
        return None


class NbaCdnSource(NewsSource):
    """从 NBA 官方 CDN 读取今日赛程并生成资讯。"""

    @property
    def name(self) -> str:
        return "nba_cdn"

    async def fetch(self, limit: int = 20) -> list[NewsItem]:
        try:
            async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
                response = await client.get(
                    CDN_SCOREBOARD_URL,
                    headers=NBA_CDN_HEADERS,
                )
                response.raise_for_status()
                data = response.json()
        except Exception as exc:
            logger.warning("NBA CDN 请求失败: %s", exc)
            return []

        items: list[NewsItem] = []
        for game in data.get("scoreboard", {}).get("games", []):
            item = _game_to_news(game)
            if item is not None:
                items.append(item)

        logger.info("NBA CDN 获取 %d 条赛事资讯", len(items))
        return items[:limit]
