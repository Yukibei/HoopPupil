"""Shared LLM helpers for news features."""

from __future__ import annotations

import logging
import os

import httpx

logger = logging.getLogger(__name__)

LLM_TIMEOUT = 60.0


class LlmConfigurationError(RuntimeError):
    """Raised when an LLM-backed feature is used without an endpoint."""


def is_llm_configured() -> bool:
    return bool(os.getenv("LLM_BASE_URL", "").strip() and os.getenv("LLM_MODEL", "").strip())


def _llm_base_url() -> str:
    base_url = os.getenv("LLM_BASE_URL", "").strip().rstrip("/")
    if not base_url:
        raise LlmConfigurationError("LLM_BASE_URL is not configured")
    return base_url


def _llm_api_key() -> str:
    return os.getenv("LLM_API_KEY", "not-required").strip() or "not-required"


def _llm_model() -> str:
    model = os.getenv("LLM_MODEL", "").strip()
    if not model:
        raise LlmConfigurationError("LLM_MODEL is not configured")
    return model


async def request_chat_completion(
    prompt: str,
    *,
    temperature: float = 0.35,
    max_tokens: int = 1500,
) -> str:
    async with httpx.AsyncClient(timeout=LLM_TIMEOUT) as client:
        response = await client.post(
            f"{_llm_base_url()}/chat/completions",
            headers={
                "Authorization": f"Bearer {_llm_api_key()}",
                "Content-Type": "application/json",
            },
            json={
                "model": _llm_model(),
                "messages": [{"role": "user", "content": prompt}],
                "temperature": temperature,
                "max_tokens": max_tokens,
            },
        )
        response.raise_for_status()
        data = response.json()
        return str(data["choices"][0]["message"]["content"]).strip()


def strip_markdown_fence(text: str) -> str:
    content = (text or "").strip()
    if not content.startswith("```"):
        return content
    lines = content.splitlines()
    if len(lines) >= 3 and lines[-1].strip() == "```":
        return "\n".join(lines[1:-1]).strip()
    return content
