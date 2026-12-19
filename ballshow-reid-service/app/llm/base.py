"""Common LLM adapter interface."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Sequence


class LLMAdapter(ABC):
    @abstractmethod
    async def chat(self, prompt: str, images: Sequence[str] | None = None) -> str:
        """Send text and optional images to the model."""

    @abstractmethod
    def get_model_name(self) -> str:
        """Return the current model identifier."""
