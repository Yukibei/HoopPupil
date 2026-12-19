"""AI summary generation for article detail pages."""

from __future__ import annotations

import logging

from app.news.llm_support import LlmConfigurationError, request_chat_completion

logger = logging.getLogger(__name__)

_FALLBACK_MSG = "暂无摘要，请查看原文"
_MIN_SOURCE_LEN = 20

SUMMARY_PROMPT = """\
你是一个体育资讯撰稿人。根据下面抓取到的网页正文或资讯线索，扩写为一篇 400-800 字的长文报道：
1. 以新闻稿风格撰写，包含引人入胜的开头、详细的主体和收尾。
2. 提炼核心信息，比如比分、球员、关键事件和数据，并在不编造事实的前提下增强可读性。
3. 使用客观中文，不要输出与原文无关的信息。
4. 若原文内容过少或无法理解，直接返回“暂无摘要，请查看原文”。
5. 文章结尾统一附上：
【原文链接】{url}

--- 网页内容 ---
{content}"""


async def generate_summary(content: str, url: str, *, title: str = "", seed_content: str = "") -> str:
    source_text = build_summary_source(content, title=title, seed_content=seed_content)
    if len(source_text.strip()) < _MIN_SOURCE_LEN:
        return f"{_FALLBACK_MSG}\n\n【原文链接】{url}"

    prompt = SUMMARY_PROMPT.format(url=url, content=source_text)

    try:
        summary = await request_chat_completion(prompt, temperature=0.35, max_tokens=1500)
        logger.info("AI 摘要生成成功: %s (长度=%d)", url[:60], len(summary))
        return summary
    except LlmConfigurationError:
        logger.info("未配置 LLM，返回资讯摘要降级内容")
        return f"{_FALLBACK_MSG}\n\n【原文链接】{url}"
    except Exception:
        logger.error("AI 摘要生成失败: %s", url, exc_info=True)
        return f"{_FALLBACK_MSG}\n\n【原文链接】{url}"


def build_summary_source(content: str, *, title: str = "", seed_content: str = "") -> str:
    article_text = _normalize_source_text(content, limit=2000)
    if len(article_text) >= 50:
        return article_text

    parts: list[str] = []
    title_text = _normalize_source_text(title, limit=120)
    seed_text = _normalize_source_text(seed_content, limit=480)

    if title_text:
        parts.append(f"标题：{title_text}")
    if seed_text:
        parts.append(f"线索：{seed_text}")

    return "\n".join(parts).strip()


def _normalize_source_text(text: str, *, limit: int) -> str:
    normalized = " ".join(str(text or "").split()).strip()
    if len(normalized) <= limit:
        return normalized
    return normalized[:limit]
