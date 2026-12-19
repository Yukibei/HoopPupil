"""赛事资讯 API：聚合多源资讯并提供统一接口。"""

from __future__ import annotations

import logging
import time
from collections import defaultdict
from urllib.parse import unquote, urlsplit

from fastapi import APIRouter, HTTPException, Query

from app.news.aggregator import get_aggregator
from app.news.extractor import extract_article
from app.news.models import NewsFeedResponse
from app.news.sources.rss_feed import DEFAULT_FEEDS
from app.news.summarizer import generate_summary

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/news", tags=["news"])

# ── 摘要缓存（内存，url → (summary, timestamp)）──
_summary_cache: dict[str, tuple[str, float]] = {}
CACHE_TTL = 86400  # 24 小时

# ── 简易限流（IP → [timestamps]）──
_rate_map: dict[str, list[float]] = defaultdict(list)
RATE_LIMIT = 10       # 每窗口最大请求数
RATE_WINDOW = 60.0    # 窗口大小（秒）


def _check_rate(client_ip: str) -> bool:
    """返回 True 表示允许通过，False 表示超限。"""
    now = time.time()
    history = _rate_map[client_ip]
    # 清除过期记录
    _rate_map[client_ip] = [t for t in history if now - t < RATE_WINDOW]
    if len(_rate_map[client_ip]) >= RATE_LIMIT:
        return False
    _rate_map[client_ip].append(now)
    return True


@router.get("/feed", response_model=NewsFeedResponse)
async def news_feed(
    limit: int = Query(default=30, ge=1, le=100, description="返回条数"),
    source: str | None = Query(default=None, description="筛选来源: nba_cdn / rss"),
) -> NewsFeedResponse:
    """聚合资讯列表，支持按来源筛选。10 分钟缓存。"""
    aggregator = get_aggregator()
    return await aggregator.get_feed(limit=limit, source=source)


@router.get("/sources")
async def news_sources() -> dict:
    """返回可用数据源列表及状态。"""
    aggregator = get_aggregator()
    return {
        "sources": aggregator.source_names,
        "status": aggregator._sources_status,
    }


@router.get("/article")
async def news_article(
    source: str = Query(..., min_length=1, max_length=64),
    url: str = Query(..., min_length=1, max_length=2048),
) -> dict[str, str]:
    for _ in range(3):
        if url.startswith("https://"):
            break
        url = unquote(url)

    source_host = next(
        (urlsplit(feed["url"]).hostname for feed in DEFAULT_FEEDS if feed["source"] == source),
        None,
    )
    parsed_url = urlsplit(url)
    if not source_host or parsed_url.scheme != "https" or parsed_url.netloc not in (source_host, f"{source_host}:443"):
        raise HTTPException(status_code=400, detail="不支持的资讯来源")

    content = await extract_article(url, allowed_hosts=frozenset((source_host,)))
    return {"content": content if len(content.strip()) > 200 else ""}


@router.get("/summary")
async def news_summary(
    url: str = Query(..., description="原文 URL"),
    title: str | None = Query(default=None, description="资讯标题，可作为扩写线索"),
    content: str | None = Query(default=None, description="资讯摘要，可作为扩写线索"),
) -> dict:
    """获取指定 URL 的 AI 摘要。有缓存直接返回，无缓存则抓取 → 提取 → 生成。

    返回格式: { "url": str, "summary": str, "cached": bool, "ai_generated": true }
    """
    # 处理前端/Java 可能双重编码的 URL
    while "%" in url:
        decoded = unquote(url)
        if decoded == url:
            break
        url = decoded
    if not url or not url.startswith("http"):
        raise HTTPException(status_code=400, detail="无效的 URL")

    # 命中缓存
    now = time.time()
    if url in _summary_cache:
        summary, ts = _summary_cache[url]
        if now - ts < CACHE_TTL and not _is_fallback_summary(summary):
            return {"url": url, "summary": summary, "cached": True, "ai_generated": True}
        _summary_cache.pop(url, None)

    # 正文提取 → AI 摘要 → 写缓存
    article_text = await extract_article(url)
    summary = await generate_summary(article_text, url, title=title or "", seed_content=content or "")
    if not _is_fallback_summary(summary):
        _summary_cache[url] = (summary, now)

    return {"url": url, "summary": summary, "cached": False, "ai_generated": True}


def _is_fallback_summary(summary: str) -> bool:
    normalized = (summary or "").strip()
    return normalized.startswith("暂无摘要") or normalized.startswith("摘要生成超时或失败")
