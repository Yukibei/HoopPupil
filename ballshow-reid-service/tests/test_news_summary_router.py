import asyncio
import unittest
from unittest.mock import AsyncMock, patch

from app.news import router as news_router
from app.news.summarizer import build_summary_source


class NewsSummaryRouterTest(unittest.TestCase):
    def setUp(self) -> None:
        news_router._summary_cache.clear()

    def tearDown(self) -> None:
        news_router._summary_cache.clear()

    def test_build_summary_source_falls_back_to_seed_content(self) -> None:
        source_text = build_summary_source(
            "",
            title="湖人险胜勇士",
            seed_content="詹姆斯末节接管比赛，湖人凭借最后两分钟的防守锁定胜局。",
        )

        self.assertIn("标题：湖人险胜勇士", source_text)
        self.assertIn("线索：詹姆斯末节接管比赛", source_text)

    def test_news_summary_does_not_cache_fallback_result(self) -> None:
        async def run_case() -> None:
            summary_mock = AsyncMock(
                side_effect=[
                    "暂无摘要，请查看原文\n\n【原文链接】https://example.com/news/1",
                    "这是一篇正常生成的扩写文章。",
                ]
            )

            with patch("app.news.router.extract_article", new=AsyncMock(return_value="")), patch(
                "app.news.router.generate_summary",
                new=summary_mock,
            ):
                first = await news_router.news_summary(
                    url="https://example.com/news/1",
                    title="测试标题",
                    content="测试摘要线索",
                )
                second = await news_router.news_summary(
                    url="https://example.com/news/1",
                    title="测试标题",
                    content="测试摘要线索",
                )

            self.assertTrue(first["summary"].startswith("暂无摘要"))
            self.assertEqual("这是一篇正常生成的扩写文章。", second["summary"])
            self.assertEqual(2, summary_mock.await_count)

        asyncio.run(run_case())

    def test_news_summary_uses_cache_for_usable_result(self) -> None:
        async def run_case() -> None:
            summary_mock = AsyncMock(return_value="这是一篇缓存可复用的扩写文章。")

            with patch("app.news.router.extract_article", new=AsyncMock(return_value="正文足够长 " * 20)), patch(
                "app.news.router.generate_summary",
                new=summary_mock,
            ):
                first = await news_router.news_summary(url="https://example.com/news/2")
                second = await news_router.news_summary(url="https://example.com/news/2")

            self.assertFalse(first["cached"])
            self.assertTrue(second["cached"])
            self.assertEqual("这是一篇缓存可复用的扩写文章。", second["summary"])
            self.assertEqual(1, summary_mock.await_count)

        asyncio.run(run_case())
