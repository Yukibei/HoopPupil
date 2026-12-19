"""DashScope OpenAI-compatible adapter."""

from __future__ import annotations

import logging
from typing import Any, Sequence

import httpx

from app.llm.base import LLMAdapter

logger = logging.getLogger(__name__)

_DEFAULT_BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1"
_DEFAULT_MODEL = "qwen-plus"
_TIMEOUT_SECONDS = 30


class DashScopeAdapter(LLMAdapter):
    def __init__(
        self,
        api_key: str,
        model: str = _DEFAULT_MODEL,
        base_url: str = _DEFAULT_BASE_URL,
    ) -> None:
        self._api_key = api_key
        self._model = model
        self._base_url = (base_url or _DEFAULT_BASE_URL).rstrip("/")
        logger.info("DashScope adapter initialized with model=%s", model)

    async def chat(self, prompt: str, images: Sequence[str] | None = None) -> str:
        url = f"{self._base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": self._model,
            "messages": [{"role": "user", "content": self._build_content(prompt, images)}],
            "temperature": 0.2,
            "max_tokens": 1024,
        }

        try:
            async with httpx.AsyncClient(timeout=_TIMEOUT_SECONDS) as client:
                response = await client.post(url, json=payload, headers=headers)
                response.raise_for_status()
                data = response.json()
                return data["choices"][0]["message"]["content"]
        except httpx.HTTPStatusError as exc:
            logger.error("DashScope API error: %s", exc.response.text)
            raise RuntimeError(f"HTTP {exc.response.status_code}") from exc
        except Exception as exc:
            logger.error("DashScope request failed: %s", exc, exc_info=True)
            raise RuntimeError(str(exc)) from exc

    def get_model_name(self) -> str:
        return self._model

    @staticmethod
    def _build_content(prompt: str, images: Sequence[str] | None) -> str | list[dict[str, Any]]:
        if not images:
            return prompt

        content: list[dict[str, Any]] = []
        for image_url in images:
            content.append({"type": "image_url", "image_url": {"url": image_url}})
        content.append({"type": "text", "text": prompt})
        return content
