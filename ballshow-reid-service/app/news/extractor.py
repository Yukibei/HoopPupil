"""Article text and cover extraction helpers for news pages."""

from __future__ import annotations

import json
import logging
import re
from urllib.parse import urljoin, urlsplit

import httpx

logger = logging.getLogger(__name__)

FETCH_TIMEOUT = 15.0
MAX_CONTENT_LEN = 12000

_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0"
    ),
    "Accept": "text/html,application/xhtml+xml",
}

_IMAGE_META_PATTERNS = [
    r'<meta[^>]+property=["\']og:image(?::url)?["\'][^>]+content=["\']([^"\']+)["\']',
    r'<meta[^>]+name=["\']twitter:image(?::src)?["\'][^>]+content=["\']([^"\']+)["\']',
]


def _iter_json_ld_items(raw: str) -> list[dict]:
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        return []

    queue = data if isinstance(data, list) else [data]
    items: list[dict] = []
    while queue:
        item = queue.pop(0)
        if not isinstance(item, dict):
            continue
        items.append(item)
        graph = item.get("@graph")
        if isinstance(graph, list):
            queue.extend(graph)
    return items


def _normalize_image_url(url: str, page_url: str) -> str:
    value = (url or "").strip()
    if not value or value.startswith("data:"):
        return ""
    return urljoin(page_url, value)


def _extract_json_ld_article(html: str) -> str:
    pattern = r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>'
    for match in re.finditer(pattern, html, re.S | re.I):
        for item in _iter_json_ld_items(match.group(1).strip()):
            atype = item.get("@type") or ""
            if isinstance(atype, list):
                atype = atype[0] if atype else ""
            if atype not in ("Article", "NewsArticle", "BlogPosting", "Report"):
                continue
            body = item.get("articleBody")
            if isinstance(body, str) and len(body.strip()) > 100:
                return body.strip()[:MAX_CONTENT_LEN]
    return ""


def _extract_json_ld_image(html: str, page_url: str) -> str:
    pattern = r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>'
    for match in re.finditer(pattern, html, re.S | re.I):
        for item in _iter_json_ld_items(match.group(1).strip()):
            image = item.get("image")
            if isinstance(image, str):
                return _normalize_image_url(image, page_url)
            if isinstance(image, dict) and image.get("url"):
                return _normalize_image_url(str(image["url"]), page_url)
            if isinstance(image, list):
                for candidate in image:
                    if isinstance(candidate, str):
                        return _normalize_image_url(candidate, page_url)
                    if isinstance(candidate, dict) and candidate.get("url"):
                        return _normalize_image_url(str(candidate["url"]), page_url)
    return ""


def _extract_nba_next_data(html: str) -> str:
    match = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    if not match:
        return ""
    try:
        data = json.loads(match.group(1))
        page_props = data.get("props", {}).get("pageProps", {})
        parts: list[str] = []

        headline = page_props.get("headline") or ""
        if headline:
            parts.append(headline)

        story = page_props.get("story")
        if isinstance(story, str) and len(story) > 20:
            parts.append(story)
        elif isinstance(story, dict) and story.get("paragraph"):
            parts.append(str(story["paragraph"]))

        game = page_props.get("game") or {}
        if game:
            status = game.get("gameStatusText") or game.get("gameStatus")
            game_time = game.get("gameEt") or game.get("gameTimeUTC")
            away = game.get("awayTeam", {}).get("teamName") or game.get("awayTeamId")
            home = game.get("homeTeam", {}).get("teamName") or game.get("homeTeamId")
            if away and home:
                parts.append(f"{away} vs {home}")
            if status:
                parts.append(str(status))
            if game_time:
                parts.append(str(game_time))

        away_score = game.get("awayScore") or game.get("awayTeam", {}).get("score")
        home_score = game.get("homeScore") or game.get("homeTeam", {}).get("score")
        if away_score is not None and home_score is not None:
            parts.append(f"比分 {away_score} : {home_score}")

        text = " ".join(part for part in parts if part).strip()
        return text[:MAX_CONTENT_LEN] if text else ""
    except (json.JSONDecodeError, KeyError, TypeError):
        return ""


def _clean_scripts(html: str) -> str:
    text = re.sub(r"<script[^>]*>.*?</script>", "", html, flags=re.S | re.I)
    text = re.sub(r"<style[^>]*>.*?</style>", "", text, flags=re.S | re.I)
    text = re.sub(r"<noscript[^>]*>.*?</noscript>", "", text, flags=re.S | re.I)
    return text


def _strip_tags(html: str) -> str:
    text = _clean_scripts(html)
    text = re.sub(r"<[^>]+>", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def _extract_meta_image(html: str, page_url: str) -> str:
    for pattern in _IMAGE_META_PATTERNS:
        match = re.search(pattern, html, re.I)
        if match:
            return _normalize_image_url(match.group(1), page_url)
    return ""


def _extract_first_content_image(html: str, page_url: str) -> str:
    cleaned = _clean_scripts(html)
    article_match = re.search(r"<article[^>]*>(.*?)</article>", cleaned, re.S | re.I)
    search_area = article_match.group(1) if article_match else cleaned
    match = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', search_area, re.I)
    if not match:
        return ""
    return _normalize_image_url(match.group(1), page_url)


def _extract_cover_image(html: str, page_url: str) -> str:
    if not html:
        return ""
    for extractor in (_extract_meta_image, _extract_json_ld_image, _extract_first_content_image):
        cover = extractor(html, page_url)
        if cover:
            return cover
    return ""


def _extract_article_block(html: str) -> str:
    cleaned = _clean_scripts(html)

    article_match = re.search(r"<article[^>]*>(.*?)</article>", cleaned, re.S | re.I)
    content_area = article_match.group(1) if article_match else cleaned
    paragraphs = re.findall(r"<p[^>]*>(.*?)</p>", content_area, re.S | re.I)
    if paragraphs:
        texts = [_strip_tags(item) for item in paragraphs]
        merged = "\n\n".join(item for item in texts if len(item) > 40)
        if merged:
            return merged

    return _strip_tags(content_area) if article_match else ""


async def _fetch_html(url: str, allowed_hosts: frozenset[str] | None = None) -> str:
    try:
        async with httpx.AsyncClient(timeout=FETCH_TIMEOUT, follow_redirects=allowed_hosts is None) as client:
            current_url = url
            for _ in range(4):
                if allowed_hosts is not None:
                    parsed = urlsplit(current_url)
                    if parsed.scheme != "https" or parsed.netloc not in allowed_hosts and not any(
                        parsed.netloc == f"{host}:443" for host in allowed_hosts
                    ):
                        return ""
                response = await client.get(current_url, headers=_HEADERS)
                if allowed_hosts is None or response.status_code not in (301, 302, 303, 307, 308):
                    break
                location = response.headers.get("location")
                if not location:
                    return ""
                current_url = urljoin(current_url, location)
            else:
                return ""
            response.raise_for_status()
            return response.text
    except Exception:
        logger.warning("正文提取请求失败: %s", url, exc_info=True)
        return ""


async def extract_article(url: str, allowed_hosts: frozenset[str] | None = None) -> str:
    html = await _fetch_html(url, allowed_hosts)
    if not html:
        return ""

    if "nba.com" in url and "/game/" in url:
        text = _extract_nba_next_data(html)
        if text and len(text.strip()) > 50:
            return text

    text = _extract_json_ld_article(html)
    if text and len(text.strip()) > 50:
        return text

    text = _extract_article_block(html)
    if len(text) > MAX_CONTENT_LEN:
        text = text[:MAX_CONTENT_LEN]
    return text


async def extract_article_cover(url: str) -> str:
    html = await _fetch_html(url)
    if not html:
        return ""
    return _extract_cover_image(html, url)
