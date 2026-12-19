"""微博体育篮球热搜数据源。

通过微博移动端 API 抓取篮球/NBA 相关热搜话题，
作为 RSS 之外的补充数据来源，丰富资讯多样性。
"""

from __future__ import annotations

import hashlib
import logging
import re
from datetime import datetime, timezone

import httpx

from app.news.models import NewsItem
from app.news.sources.base import NewsSource

logger = logging.getLogger(__name__)

# 微博热搜移动端 API（公开接口，无需认证）
WEIBO_HOT_URL = "https://m.weibo.cn/api/container/getIndex"
WEIBO_SEARCH_URL = "https://m.weibo.cn/api/container/getIndex"

# 篮球关键词过滤
BASKETBALL_KEYWORDS = re.compile(
    r"NBA|CBA|篮球|湖人|勇士|凯尔特人|快船|独行侠|掘金|雷霆|森林狼|太阳|"
    r"76人|热火|雄鹿|骑士|尼克斯|步行者|魔术|篮网|公牛|活塞|猛龙|老鹰|"
    r"开拓者|国王|马刺|火箭|灰熊|鹈鹕|爵士|奇才|黄蜂|"
    r"詹姆斯|库里|杜兰特|字母哥|约基奇|东契奇|恩比德|塔图姆|"
    r"布克|哈登|欧文|利拉德|莫兰特|文班|"
    r"选秀|交易|转会|季后赛|总决赛|全明星|扣篮|三分|MVP|FMVP",
    re.IGNORECASE,
)

REQUEST_TIMEOUT = 8.0
HEADERS = {
    "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) "
                  "AppleWebKit/605.1.15 (KHTML, like Gecko) "
                  "Mobile/15E148 MicroMessenger/8.0.0",
    "Referer": "https://m.weibo.cn/",
}


def _make_id(text: str) -> str:
    return f"weibo:{hashlib.md5(text.encode('utf-8')).hexdigest()[:12]}"


def _infer_news_type(text: str) -> str:
    # 转会/交易类优先
    if re.search(
        r"转会|交易|签约|续约|裁员|买断|选秀|加盟|离队|报价|合同|自由球员|薪资|顶薪|底薪",
        text,
    ):
        return "transfer"
    if re.search(r"战报|比分|击败|大胜|险胜|逆转|不敌|胜负|赢|输|淘汰|横扫|晋级", text):
        return "result"
    if re.search(r"预告|前瞻|今晚|明日|对阵|即将|赛程|开赛|首战|G\d|第\d场", text):
        return "preview"
    return "general"


class WeiboHotSource(NewsSource):
    """微博体育篮球热搜数据源。"""

    @property
    def name(self) -> str:
        return "weibo_hot"

    async def fetch(self, limit: int = 20) -> list[NewsItem]:
        items: list[NewsItem] = []
        try:
            async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
                # 微博热搜榜
                hot_items = await self._fetch_hot_search(client)
                items.extend(hot_items)

                # 微博体育超话
                sport_items = await self._fetch_sport_topic(client)
                items.extend(sport_items)
        except Exception:
            logger.warning("微博热搜抓取失败", exc_info=True)
            return []

        # 去重
        seen: set[str] = set()
        deduped: list[NewsItem] = []
        for item in items:
            if item.title not in seen:
                seen.add(item.title)
                deduped.append(item)

        deduped.sort(key=lambda x: x.view_count, reverse=True)
        logger.info("微博热搜获取 %d 条篮球资讯", len(deduped[:limit]))
        return deduped[:limit]

    async def _fetch_hot_search(self, client: httpx.AsyncClient) -> list[NewsItem]:
        """从微博热搜榜筛选篮球相关条目。"""
        items: list[NewsItem] = []
        try:
            resp = await client.get(
                WEIBO_HOT_URL,
                params={"containerid": "106003type=25&t=3&disable_hot=1&filter_type=realtimehot"},
                headers=HEADERS,
                follow_redirects=True,
            )
            resp.raise_for_status()
            data = resp.json()

            cards = data.get("data", {}).get("cards", [])
            for card in cards:
                card_group = card.get("card_group", [])
                for entry in card_group:
                    title = entry.get("desc", "").strip()
                    if not title:
                        continue
                    if not BASKETBALL_KEYWORDS.search(title):
                        continue

                    hot_value = 0
                    desc_extr = entry.get("desc_extr", "")
                    if desc_extr and str(desc_extr).isdigit():
                        hot_value = int(desc_extr)

                    scheme = entry.get("scheme", "")
                    url = f"https://s.weibo.com/weibo?q={title}" if not scheme.startswith("http") else scheme

                    items.append(NewsItem(
                        id=_make_id(title),
                        title=title,
                        content=f"微博热搜 | 热度: {hot_value:,}" if hot_value else "微博热搜话题",
                        cover_img="",
                        news_type=_infer_news_type(title),
                        source="weibo_hot",
                        publish_time=datetime.now(timezone.utc).isoformat(),
                        url=url,
                        view_count=hot_value,
                    ))
        except Exception:
            logger.debug("微博热搜榜请求失败", exc_info=True)

        return items

    async def _fetch_sport_topic(self, client: httpx.AsyncClient) -> list[NewsItem]:
        """从微博体育频道获取篮球资讯。"""
        items: list[NewsItem] = []
        try:
            resp = await client.get(
                WEIBO_SEARCH_URL,
                params={"containerid": "100808fc439dedbb06ca5fd858848e521b8716"},  # 篮球超话
                headers=HEADERS,
                follow_redirects=True,
            )
            resp.raise_for_status()
            data = resp.json()

            cards = data.get("data", {}).get("cards", [])
            for card in cards:
                mblog = card.get("mblog")
                if not mblog:
                    continue

                text = re.sub(r"<[^>]+>", "", mblog.get("text", ""))
                title = text[:60].strip()
                if not title:
                    continue

                created_at = mblog.get("created_at", "")
                reposts = mblog.get("reposts_count", 0)
                comments = mblog.get("comments_count", 0)
                attitudes = mblog.get("attitudes_count", 0)
                hot_value = reposts + comments + attitudes

                mid = mblog.get("mid", "") or mblog.get("id", "")
                url = f"https://m.weibo.cn/detail/{mid}" if mid else ""

                # 取第一张图作为封面
                pics = mblog.get("pics", [])
                cover = pics[0].get("url", "") if pics else ""

                items.append(NewsItem(
                    id=_make_id(f"topic_{mid}"),
                    title=title,
                    content=text[:200],
                    cover_img=cover,
                    news_type=_infer_news_type(title),
                    source="weibo_hot",
                    publish_time=datetime.now(timezone.utc).isoformat(),
                    url=url,
                    view_count=hot_value,
                ))
        except Exception:
            logger.debug("微博体育超话请求失败", exc_info=True)

        return items
