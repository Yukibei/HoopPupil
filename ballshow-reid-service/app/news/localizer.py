"""Localization helpers for aggregated news items."""

from __future__ import annotations

import asyncio
import json
import logging
import os
import re
from html import unescape

from app.news.llm_support import is_llm_configured, request_chat_completion, strip_markdown_fence
from app.news.models import NewsItem

logger = logging.getLogger(__name__)

_CJK_RE = re.compile(r"[\u4e00-\u9fff]")
LOCALIZE_BATCH_TIMEOUT = 16.0
LOCALIZE_BATCH_SIZE = 3
LOCALIZE_CONCURRENCY = 2
_MAX_TITLE_CHARS = 96
_MAX_CONTENT_CHARS = 160
_LOCALIZE_PROMPT = """你是中文篮球资讯编辑，请把输入数组中的资讯改写成适合中文网站卡片展示的标题和摘要。
要求：
1. 只能基于输入信息改写，不得补充输入里没有出现的事实。
2. title 输出自然、简洁的中文标题，保留球队、球员、比分、结果等关键信息。
3. content 输出 36 到 80 个中文字符的一段式摘要。
4. 返回 JSON 数组，每项只保留 id、title、content 三个字段。
5. 不要输出 Markdown，不要解释。
输入：{payload}
"""


def _normalize_text(value: str) -> str:
    text = unescape(str(value or "")).strip()
    return re.sub(r"\s+", " ", text)


def _contains_chinese(text: str) -> bool:
    return bool(_CJK_RE.search(text or ""))


def _needs_localization(item: NewsItem) -> bool:
    if item.source == "nba_cdn":
        return False
    title = _normalize_text(item.title)
    content = _normalize_text(item.content)
    if not title and not content:
        return False
    return not (_contains_chinese(title) and _contains_chinese(content))


def _build_payload(items: list[NewsItem]) -> str:
    payload = [
        {
            "id": item.id,
            "title": _normalize_text(item.title)[:_MAX_TITLE_CHARS],
            "content": _normalize_text(item.content)[:_MAX_CONTENT_CHARS],
            "source": item.source,
            "team_name": _normalize_text(item.team_name or ""),
        }
        for item in items
    ]
    return json.dumps(payload, ensure_ascii=False, separators=(",", ":"))


def _parse_localized_items(raw: str) -> dict[str, dict[str, str]]:
    cleaned = strip_markdown_fence(raw)
    data = json.loads(cleaned)
    if isinstance(data, dict):
        data = data.get("items", [])
    if not isinstance(data, list):
        return {}
    result: dict[str, dict[str, str]] = {}
    for item in data:
        if not isinstance(item, dict):
            continue
        item_id = str(item.get("id") or "").strip()
        if not item_id:
            continue
        result[item_id] = {
            "title": _normalize_text(item.get("title", "")),
            "content": _normalize_text(item.get("content", "")),
        }
    return result


def _chunk_items(items: list[NewsItem], chunk_size: int) -> list[list[NewsItem]]:
    return [items[index : index + chunk_size] for index in range(0, len(items), chunk_size)]


def _resolve_max_tokens(item_count: int) -> int:
    return min(1200, 180 + item_count * 220)


async def _localize_batch(items: list[NewsItem]) -> dict[str, dict[str, str]]:
    prompt = _LOCALIZE_PROMPT.format(payload=_build_payload(items))
    raw = await asyncio.wait_for(
        request_chat_completion(
            prompt,
            temperature=0.15,
            max_tokens=_resolve_max_tokens(len(items)),
        ),
        timeout=LOCALIZE_BATCH_TIMEOUT,
    )
    return _parse_localized_items(raw)


async def _localize_safely(items: list[NewsItem]) -> dict[str, dict[str, str]]:
    try:
        return await _localize_batch(items)
    except Exception as exc:
        logger.warning("资讯中文化失败，保留 %d 条原始内容: %s", len(items), exc)
        return {}


def _localization_enabled() -> bool:
    configured = os.getenv("NEWS_LOCALIZATION_ENABLED")
    if configured is None:
        return is_llm_configured()
    return configured.strip().lower() in {"1", "true", "yes", "on"}


def _pick_localized_value(current: str, candidate: str) -> str:
    if not candidate:
        return current
    if _contains_chinese(candidate):
        return candidate
    return current


async def localize_news_items(items: list[NewsItem]) -> list[NewsItem]:
    if not _localization_enabled():
        return items
    candidates = [item for item in items if _needs_localization(item)]
    if not candidates:
        return items

    localized_map: dict[str, dict[str, str]] = {}
    semaphore = asyncio.Semaphore(LOCALIZE_CONCURRENCY)

    async def localize_batch_items(batch: list[NewsItem]) -> None:
        async with semaphore:
            localized_map.update(await _localize_safely(batch))

    batches = _chunk_items(candidates, LOCALIZE_BATCH_SIZE)
    await asyncio.gather(*(localize_batch_items(batch) for batch in batches))

    for item in candidates:
        localized = localized_map.get(item.id)
        if not localized:
            continue
        item.title = _pick_localized_value(item.title, localized.get("title", ""))
        item.content = _pick_localized_value(item.content, localized.get("content", ""))
    return items
