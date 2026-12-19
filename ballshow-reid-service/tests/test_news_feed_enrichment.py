import asyncio
import json
import unittest
from unittest.mock import AsyncMock, patch

from app.news.extractor import _extract_cover_image
from app.news.models import NewsItem
from app.news.sources.rss_feed import _parse_rss_xml


class NewsFeedEnrichmentTest(unittest.TestCase):
    def test_extract_cover_image_prefers_open_graph(self) -> None:
        html = """
        <html>
          <head>
            <meta property="og:image" content="https://cdn.example.com/cover.jpg" />
            <meta name="twitter:image" content="https://cdn.example.com/twitter.jpg" />
          </head>
          <body></body>
        </html>
        """

        cover = _extract_cover_image(html, "https://example.com/article")

        self.assertEqual("https://cdn.example.com/cover.jpg", cover)

    def test_parse_rss_xml_decodes_entities_and_extracts_description_image(self) -> None:
        xml_text = """
        <rss version="2.0">
          <channel>
            <item>
              <title>Bucks&#39; win over Lakers</title>
              <link>https://example.com/news/1</link>
              <description><![CDATA[
                <p><img src="https://img.example.com/news-1.jpg"/></p>
                <p>The Bucks hold off the Lakers late in the fourth quarter.</p>
              ]]></description>
              <pubDate>Sun, 29 Mar 2026 10:00:00 GMT</pubDate>
            </item>
          </channel>
        </rss>
        """

        items = _parse_rss_xml(xml_text, source="rss_test", news_type="general")

        self.assertEqual(1, len(items))
        self.assertEqual("Bucks' win over Lakers", items[0].title)
        self.assertEqual("https://img.example.com/news-1.jpg", items[0].cover_img)
        self.assertIn("Bucks hold off the Lakers", items[0].content)

    def test_localize_news_items_applies_llm_result(self) -> None:
        async def run_case() -> None:
            from app.news.localizer import localize_news_items

            items = [
                NewsItem(
                    id="rss:test-1",
                    title="Bucks beat Lakers in thriller",
                    content="Milwaukee closed the game on a late run to beat Los Angeles.",
                    source="rss_espn",
                    publish_time="2026-03-29T18:00:00+08:00",
                    url="https://example.com/news/1",
                )
            ]

            llm_result = json.dumps(
                [
                    {
                        "id": "rss:test-1",
                        "title": "\u96c4\u9e7f\u672b\u8282\u53d1\u529b\u9669\u80dc\u6e56\u4eba",
                        "content": "\u96c4\u9e7f\u5728\u672b\u8282\u6253\u51fa\u5173\u952e\u653b\u52bf\uff0c\u6700\u7ec8\u9669\u80dc\u6d1b\u6749\u77f6\uff0c\u6bd4\u8d5b\u8282\u594f\u76f4\u5230\u6700\u540e\u624d\u5206\u51fa\u9ad8\u4e0b\u3002",
                    }
                ],
                ensure_ascii=False,
            )

            with patch("app.news.localizer.request_chat_completion", new=AsyncMock(return_value=llm_result)):
                localized = await localize_news_items(items)

            self.assertEqual("\u96c4\u9e7f\u672b\u8282\u53d1\u529b\u9669\u80dc\u6e56\u4eba", localized[0].title)
            self.assertIn("\u96c4\u9e7f\u5728\u672b\u8282\u6253\u51fa\u5173\u952e\u653b\u52bf", localized[0].content)

        asyncio.run(run_case())

    def test_localize_news_items_batches_candidates(self) -> None:
        async def run_case() -> None:
            from app.news.localizer import localize_news_items

            items = [
                NewsItem(
                    id="rss:test-batch-1",
                    title="Bucks beat Lakers in thriller",
                    content="Milwaukee closed the game on a late run to beat Los Angeles.",
                    source="rss_espn",
                    publish_time="2026-03-29T18:00:00+08:00",
                    url="https://example.com/news/1",
                ),
                NewsItem(
                    id="rss:test-batch-2",
                    title="Warriors pull away from Suns in third quarter",
                    content="Golden State used a 16-2 run to control the game after halftime.",
                    source="rss_yahoo",
                    publish_time="2026-03-29T18:10:00+08:00",
                    url="https://example.com/news/2",
                ),
                NewsItem(
                    id="rss:test-batch-3",
                    title="Celtics edge Heat behind balanced scoring",
                    content="Boston survived Miami's late push with balanced production on both ends.",
                    source="rss_sina",
                    publish_time="2026-03-29T18:20:00+08:00",
                    url="https://example.com/news/3",
                ),
            ]

            call_sizes: list[int] = []

            async def fake_completion(prompt: str, **_: object) -> str:
                payload = json.loads(prompt[prompt.index("[") : prompt.rindex("]") + 1])
                call_sizes.append(len(payload))
                return json.dumps(
                    [
                        {
                            "id": payload_item["id"],
                            "title": f"\u4e2d\u6587\u6807\u9898 {index + 1}",
                            "content": f"\u4e2d\u6587\u6458\u8981 {index + 1}",
                        }
                        for index, payload_item in enumerate(payload)
                    ],
                    ensure_ascii=False,
                )

            with patch("app.news.localizer.request_chat_completion", new=AsyncMock(side_effect=fake_completion)):
                localized = await localize_news_items(items)

            self.assertEqual([3], call_sizes)
            self.assertEqual("\u4e2d\u6587\u6807\u9898 1", localized[0].title)
            self.assertEqual("\u4e2d\u6587\u6807\u9898 2", localized[1].title)
            self.assertEqual("\u4e2d\u6587\u6807\u9898 3", localized[2].title)

        asyncio.run(run_case())

    def test_localize_news_items_splits_failed_batch(self) -> None:
        async def run_case() -> None:
            from app.news.localizer import localize_news_items

            items = [
                NewsItem(
                    id="rss:test-split-1",
                    title="Knicks rally late to beat Bulls",
                    content="New York took control with a decisive closing stretch in the fourth quarter.",
                    source="rss_espn",
                    publish_time="2026-03-29T19:00:00+08:00",
                    url="https://example.com/news/11",
                ),
                NewsItem(
                    id="rss:test-split-2",
                    title="Thunder remain hot with road win over Mavericks",
                    content="Oklahoma City executed well late and protected the lead on the road.",
                    source="rss_yahoo",
                    publish_time="2026-03-29T19:10:00+08:00",
                    url="https://example.com/news/12",
                ),
                NewsItem(
                    id="rss:test-split-3",
                    title="Clippers hold off Pelicans in tight finish",
                    content="Los Angeles made enough stops in the final two minutes to seal the result.",
                    source="rss_sina",
                    publish_time="2026-03-29T19:20:00+08:00",
                    url="https://example.com/news/13",
                ),
            ]

            call_sizes: list[int] = []

            async def fake_completion(prompt: str, **_: object) -> str:
                payload = json.loads(prompt[prompt.index("[") : prompt.rindex("]") + 1])
                call_sizes.append(len(payload))
                if len(payload) > 1:
                    raise asyncio.TimeoutError()
                item = payload[0]
                return json.dumps(
                    [
                        {
                            "id": item["id"],
                            "title": "\u5355\u6761\u91cd\u8bd5\u4e2d\u6587\u6807\u9898",
                            "content": "\u5355\u6761\u91cd\u8bd5\u4e2d\u6587\u6458\u8981",
                        }
                    ],
                    ensure_ascii=False,
                )

            with patch("app.news.localizer.request_chat_completion", new=AsyncMock(side_effect=fake_completion)):
                localized = await localize_news_items(items)

            self.assertEqual(3, call_sizes[0])
            self.assertGreater(len(call_sizes), 1)
            for item in localized:
                self.assertEqual("\u5355\u6761\u91cd\u8bd5\u4e2d\u6587\u6807\u9898", item.title)
                self.assertEqual("\u5355\u6761\u91cd\u8bd5\u4e2d\u6587\u6458\u8981", item.content)

        asyncio.run(run_case())


if __name__ == "__main__":
    unittest.main()
