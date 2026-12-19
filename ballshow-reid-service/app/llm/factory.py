"""Factory for LLM adapters."""

from __future__ import annotations

import logging
from typing import Sequence

from app.llm.base import LLMAdapter

logger = logging.getLogger(__name__)


class MockLLMAdapter(LLMAdapter):
    async def chat(self, prompt: str, images: Sequence[str] | None = None) -> str:
        return (
            '{"verdict":"suspect","confidence":60,"features":['
            '{"name":"鞋底纹路","score":60},'
            '{"name":"缝线工艺","score":60},'
            '{"name":"材质质感","score":60},'
            '{"name":"Logo标识","score":60},'
            '{"name":"色差分析","score":60},'
            '{"name":"鞋型轮廓","score":60}'
            '],"remark":"当前为 mock 结果，请配置真实多模态模型。"}'
        )

    def get_model_name(self) -> str:
        return "mock-llm"


class LLMFactory:
    @staticmethod
    def create(
        provider: str = "mock",
        api_key: str = "",
        model: str = "",
        base_url: str = "",
    ) -> LLMAdapter:
        if provider == "dashscope":
            from app.llm.dashscope_adapter import DashScopeAdapter

            return DashScopeAdapter(api_key=api_key, model=model or "qwen-plus", base_url=base_url or "")

        if provider == "deepseek":
            from app.llm.deepseek_adapter import DeepSeekAdapter

            return DeepSeekAdapter(api_key=api_key, model=model or "deepseek-chat", base_url=base_url or "")

        if provider == "openai_compat":
            if "dashscope" in base_url:
                from app.llm.dashscope_adapter import DashScopeAdapter

                return DashScopeAdapter(api_key=api_key, model=model, base_url=base_url)

            from app.llm.deepseek_adapter import DeepSeekAdapter

            return DeepSeekAdapter(api_key=api_key, model=model, base_url=base_url)

        if provider != "mock":
            logger.warning("Unknown LLM provider '%s', falling back to mock", provider)

        return MockLLMAdapter()
