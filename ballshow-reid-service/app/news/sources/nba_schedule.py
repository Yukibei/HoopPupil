"""NBA 赛程预告数据源。

通过 NBA CDN 的 scheduleLeagueV2 接口获取未来 7 天赛程，
生成「赛事预告」类型资讯，弥补 todaysScoreboard 只有当日数据的不足。
"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone

import httpx

from app.nba.teams import TEAM_CN
from app.news.models import NewsItem
from app.news.sources.base import NewsSource
from app.routers.nba.schedule_support import NBA_CDN_HEADERS

logger = logging.getLogger(__name__)

BJT = timezone(timedelta(hours=8))
REQUEST_TIMEOUT = 10.0

# NBA CDN 赛季赛程接口
# scheduleLeagueV2 已废弃（2025-26 起返回 403），改用带赛季后缀的端点
SCHEDULE_URL = "https://cdn.nba.com/static/json/staticData/scheduleLeagueV2_2025.json"

# 备选：按周围绕实时记分板兜底
FALLBACK_URL = "https://cdn.nba.com/static/json/liveData/scoreboard/todaysScoreboard_00.json"


def _team_cn(team: dict) -> str:
    name = team.get("teamName", "")
    tricode = team.get("teamTricode", "")
    return TEAM_CN.get(name, tricode or name or "TBD")


def _parse_utc(utc_str: str) -> datetime | None:
    if not utc_str:
        return None
    try:
        return datetime.fromisoformat(utc_str.replace("Z", "+00:00"))
    except ValueError:
        return None


class NbaScheduleSource(NewsSource):
    """从 NBA CDN 赛程接口生成未来 7 天赛事预告。"""

    @property
    def name(self) -> str:
        return "nba_schedule"

    async def fetch(self, limit: int = 20) -> list[NewsItem]:
        try:
            async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
                resp = await client.get(
                    SCHEDULE_URL,
                    headers=NBA_CDN_HEADERS,
                )
                resp.raise_for_status()
                data = resp.json()
        except Exception:
            logger.warning("NBA 赛程接口请求失败", exc_info=True)
            return []

        now_bjt = datetime.now(BJT)
        cutoff = now_bjt + timedelta(days=7)
        items: list[NewsItem] = []

        game_dates = (
            data.get("leagueSchedule", {}).get("gameDates", [])
        )

        for date_entry in game_dates:
            games = date_entry.get("games", [])
            for game in games:
                game_time_utc = game.get("gameDateTimeUTC", "") or game.get("gameTimeUTC", "")
                dt = _parse_utc(game_time_utc)
                if dt is None:
                    continue

                dt_bjt = dt.astimezone(BJT)

                # 只取今天之后 ~ 7天内的未开始比赛
                if dt_bjt < now_bjt or dt_bjt > cutoff:
                    continue

                game_status = game.get("gameStatus", 1)
                if game_status != 1:  # 1=未开始
                    continue

                home = game.get("homeTeam", {})
                away = game.get("awayTeam", {})
                home_cn = _team_cn(home)
                away_cn = _team_cn(away)
                game_id = game.get("gameId", "")

                time_str = dt_bjt.strftime("%m月%d日 %H:%M")
                weekday = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"][dt_bjt.weekday()]

                title = f"【预告】{away_cn} vs {home_cn} · {time_str} {weekday}"
                content = (
                    f"{away_cn}将于北京时间{time_str}（{weekday}）客场挑战{home_cn}。"
                )

                # 赛事附加信息
                series_text = game.get("seriesText", "")
                if series_text:
                    content += f" {series_text}"

                arena = game.get("arenaName", "")
                if arena:
                    content += f" 场馆: {arena}"

                away_id = away.get("teamId", 0)
                cover = f"https://cdn.nba.com/logos/nba/{away_id}/global/L/logo.png" if away_id else ""

                items.append(NewsItem(
                    id=f"nba_sched:{game_id}",
                    title=title,
                    content=content,
                    cover_img=cover,
                    news_type="preview",
                    source="nba_schedule",
                    team_name=home_cn,
                    match_info=f"{away_cn} vs {home_cn}",
                    publish_time=dt_bjt.isoformat(),
                    url=f"https://www.nba.com/game/{game_id}",
                ))

        items.sort(key=lambda x: x.publish_time)
        logger.info("NBA 赛程预告获取 %d 场（未来7天）", len(items[:limit]))
        return items[:limit]
