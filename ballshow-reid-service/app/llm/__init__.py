"""LLM 适配器模块 —— 提供统一的大语言模型调用接口。"""

from app.llm.base import LLMAdapter
from app.llm.factory import LLMFactory, MockLLMAdapter

__all__ = ["LLMAdapter", "LLMFactory", "MockLLMAdapter"]
