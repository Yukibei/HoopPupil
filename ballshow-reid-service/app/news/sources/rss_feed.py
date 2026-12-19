"""RSS/Atom news source implementation."""

from __future__ import annotations

import hashlib
import logging
import re
import asyncio
from datetime import datetime, timezone
from html import unescape

import httpx

from app.news.models import NewsItem
from app.news.sources.base import NewsSource

logger = logging.getLogger(__name__)

REQUEST_TIMEOUT = 10.0

DEFAULT_FEEDS: list[dict[str, str]] = [
    {
        "url": "https://www.espn.com/espn/rss/nba/news",
        "source": "rss_espn",
        "news_type": "general",
        "label": "ESPN NBA",
    },
    {
        "url": "https://www.cbssports.com/rss/headlines/nba/",
        "source": "rss_cbs",
        "news_type": "general",
        "label": "CBS Sports NBA",
    },
    {
        "url": "https://www.basketballnews.com/feed",
        "source": "bball_news",
        "news_type": "general",
        "label": "Basketball News",
    },
    {
        "url": "https://www.basketballinsiders.com/feed/",
        "source": "basketball_insiders",
        "news_type": "general",
        "label": "Basketball Insiders",
    },
]


def _clean_text(value: str) -> str:
    return re.sub(r"\s+", " ", unescape(value or "")).strip()


def _strip_html(html: str) -> str:
    text = re.sub(r"<[^>]+>", " ", html or "")
    return _clean_text(text)


def _parse_date(date_str: str) -> str:
    from email.utils import parsedate_to_datetime

    try:
        return parsedate_to_datetime(date_str).isoformat()
    except Exception:
        return date_str


def _extract_first_img(html: str) -> str:
    if not html:
        return ""
    match = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', html, re.IGNORECASE)
    return _clean_text(match.group(1)) if match else ""


def _infer_news_type(title: str, content: str = "") -> str:
    text = f"{title} {content}"
    # 转会/交易类（优先级最高，避免被 result 误判）
    if re.search(
        r"转会|交易|签约|续约|裁员|选秀|加盟|离队|买断|报价|合同|自由球员|薪资|工资帽|"
        r"trade|traded|sign|signed|waive|free.?agent|extension|contract|buyout|draft|roster",
        text, re.IGNORECASE,
    ):
        return "transfer"
    # 比赛结果
    if re.search(r"战报|比分|击败|大胜|险胜|逆转|不敌|胜负|淘汰|横扫|晋级", text):
        return "result"
    # 赛事预告
    if re.search(
        r"预告|即将|前瞻|对阵|今日|明日|赛程|揭幕|开赛|首战|系列赛|G\d|第\d场",
        text,
    ):
        return "preview"
    return "general"


def _parse_rss_xml(xml_text: str, source: str, news_type: str) -> list[NewsItem]:
    items: list[NewsItem] = []
    import xml.etree.ElementTree as ET

    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        logger.warning("RSS XML 解析失败 (source=%s)", source)
        return []

    for item_el in root.iter("item"):
        title = _clean_text(item_el.findtext("title") or "")
        if not title:
            continue

        link = _clean_text(item_el.findtext("link") or "")
        desc = item_el.findtext("description") or ""
        pub_date = _clean_text(item_el.findtext("pubDate") or "")

        cover = ""
        enclosure = item_el.find("enclosure")
        if enclosure is not None and "image" in (enclosure.get("type") or ""):
            cover = _clean_text(enclosure.get("url", ""))
        if not cover:
            media = item_el.find("{http://search.yahoo.com/mrss/}content")
            if media is not None:
                cover = _clean_text(media.get("url", ""))
        if not cover:
            cover = _extract_first_img(desc)

        content = _strip_html(desc)[:300] if desc else ""
        inferred_type = _infer_news_type(title, content) or news_type
        publish_time = _parse_date(pub_date) if pub_date else datetime.now(timezone.utc).isoformat()
        item_id = f"{source}:{hashlib.md5(title.encode('utf-8')).hexdigest()[:12]}"

        items.append(
            NewsItem(
                id=item_id,
                title=title,
                content=content,
                cover_img=cover,
                news_type=inferred_type,
                source=source,
                publish_time=publish_time,
                url=link or None,
            )
        )

    if items:
        return items

    for entry in root.iter("{http://www.w3.org/2005/Atom}entry"):
        title = _clean_text(entry.findtext("{http://www.w3.org/2005/Atom}title") or "")
        if not title:
            continue

        link_el = entry.find("{http://www.w3.org/2005/Atom}link")
        link = _clean_text(link_el.get("href", "")) if link_el is not None else ""
        summary = entry.findtext("{http://www.w3.org/2005/Atom}summary") or ""
        updated = _clean_text(entry.findtext("{http://www.w3.org/2005/Atom}updated") or "")
        content = _strip_html(summary)[:300] if summary else ""
        publish_time = updated if updated else datetime.now(timezone.utc).isoformat()

        items.append(
            NewsItem(
                id=f"{source}:{hashlib.md5(title.encode('utf-8')).hexdigest()[:12]}",
                title=title,
                content=content,
                cover_img=_extract_first_img(summary),
                news_type=_infer_news_type(title, content) or news_type,
                source=source,
                publish_time=publish_time,
                url=link or None,
            )
        )

    return items


class RssFeedSource(NewsSource):
    def __init__(self, feeds: list[dict[str, str]] | None = None) -> None:
        self._feeds = feeds or DEFAULT_FEEDS

    @property
    def name(self) -> str:
        return "rss"

    async def fetch(self, limit: int = 20) -> list[NewsItem]:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            results = await asyncio.gather(
                *(self._fetch_single_feed(client, feed) for feed in self._feeds),
                return_exceptions=True,
            )

        all_items: list[NewsItem] = []
        for result in results:
            if isinstance(result, list):
                all_items.extend(result)

        all_items.sort(key=lambda item: item.publish_time, reverse=True)
        return all_items[:limit]

    async def _fetch_single_feed(
        self,
        client: httpx.AsyncClient,
        feed: dict[str, str],
    ) -> list[NewsItem]:
        url = feed["url"]
        source = feed.get("source", "rss")
        news_type = feed.get("news_type", "general")
        try:
            response = await client.get(
                url,
                headers={"User-Agent": "Mozilla/5.0 (compatible; BallShow/1.0)"},
                follow_redirects=True,
            )
            response.raise_for_status()
            items = _parse_rss_xml(response.text, source, news_type)
            logger.info("RSS [%s] 获取 %d 条", feed.get("label", url), len(items))
            return items
        except Exception:
            logger.warning("RSS [%s] 请求失败", feed.get("label", url), exc_info=True)
            return []
