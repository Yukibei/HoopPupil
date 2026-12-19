"""Aggregate and enrich news items from multiple sources."""

from __future__ import annotations

import asyncio
import logging
import time

from app.news.extractor import extract_article_cover
from app.news.localizer import localize_news_items
from app.news.models import NewsFeedResponse, NewsItem
from app.news.sources.base import NewsSource
from app.news.sources.rss_feed import RssFeedSource

logger = logging.getLogger(__name__)

CACHE_TTL = 600
COVER_LOOKUP_CONCURRENCY = 6
COVER_LOOKUP_LIMIT = 4
COVER_LOOKUP_TIMEOUT = 4.0


class NewsAggregator:
    def __init__(self) -> None:
        self._sources: list[NewsSource] = [
            RssFeedSource(),
        ]
        self._cache: list[NewsItem] = []
        self._cache_ts: float = 0.0
        self._sources_status: dict[str, str] = {}
        self._localization_task: asyncio.Task[list[NewsItem]] | None = None

    @property
    def source_names(self) -> list[str]:
        return [source.name for source in self._sources]

    async def get_feed(self, limit: int = 30, source: str | None = None) -> NewsFeedResponse:
        now = time.time()
        if now - self._cache_ts > CACHE_TTL or not self._cache:
            await self._refresh()

        items = self._cache
        if source:
            items = [item for item in items if item.source == source]

        response_items = items[:limit]
        await self._fill_missing_covers(response_items)
        if self._localization_task is None:
            self._localization_task = asyncio.create_task(localize_news_items(self._cache))
        return NewsFeedResponse(items=response_items, total=len(items), sources_status=self._sources_status)

    async def _refresh(self) -> None:
        all_items: list[NewsItem] = []
        self._sources_status.clear()

        # 并行抓取所有数据源，避免串行导致首次加载超时
        async def _fetch_one(source: NewsSource) -> tuple[str, list[NewsItem]]:
            try:
                items = await asyncio.wait_for(source.fetch(limit=50), timeout=15.0)
                return source.name, items
            except asyncio.TimeoutError:
                logger.warning("数据源[%s] 抓取超时(15s)", source.name)
                return source.name, []
            except Exception:
                logger.warning("数据源[%s] 抓取失败", source.name, exc_info=True)
                return source.name, []

        results = await asyncio.gather(
            *(_fetch_one(source) for source in self._sources),
            return_exceptions=True,
        )

        for result in results:
            if isinstance(result, Exception):
                continue
            name, items = result
            all_items.extend(items)
            self._sources_status[name] = "ok" if items else "empty"
            logger.info("数据源[%s] -> %d 条", name, len(items))

        deduped = self._dedupe_items(all_items)
        deduped.sort(key=lambda item: item.publish_time, reverse=True)

        self._cache = deduped
        self._cache_ts = time.time()
        if self._localization_task and not self._localization_task.done():
            self._localization_task.cancel()
        self._localization_task = None
        logger.info("资讯聚合完成: %d 条（去重后）", len(deduped))

    def _dedupe_items(self, items: list[NewsItem]) -> list[NewsItem]:
        seen: set[str] = set()
        deduped: list[NewsItem] = []
        for item in items:
            key = (item.url or item.title).split("?", 1)[0].rstrip("/").lower()
            if key in seen:
                continue
            seen.add(key)
            deduped.append(item)
        return deduped

    async def _fill_missing_covers(self, items: list[NewsItem]) -> None:
        candidates = [
            item
            for item in items
            if item.source != "nba_cdn" and not item.cover_img and item.url
        ][:COVER_LOOKUP_LIMIT]
        if not candidates:
            return

        semaphore = asyncio.Semaphore(COVER_LOOKUP_CONCURRENCY)

        async def enrich(item: NewsItem) -> None:
            async with semaphore:
                try:
                    cover = await asyncio.wait_for(
                        extract_article_cover(item.url or ""),
                        timeout=COVER_LOOKUP_TIMEOUT,
                    )
                    if cover:
                        item.cover_img = cover
                except Exception:
                    logger.debug("封面补抓失败: %s", item.url, exc_info=True)

        await asyncio.gather(*(enrich(item) for item in candidates), return_exceptions=True)


_aggregator: NewsAggregator | None = None


def get_aggregator() -> NewsAggregator:
    global _aggregator
    if _aggregator is None:
        _aggregator = NewsAggregator()
    return _aggregator


async def preheat_news_cache() -> None:
    """应用启动时预热资讯缓存，避免首次请求阻塞。"""
    try:
        aggregator = get_aggregator()
        await aggregator.get_feed(limit=30)
        logger.info("资讯缓存预热完成，共 %d 条", len(aggregator._cache))
    except Exception:
        logger.warning("资讯缓存预热失败，首次请求将触发抓取", exc_info=True)
