from __future__ import annotations

import sys
import unittest
from pathlib import Path

CURRENT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(CURRENT_DIR))

from w2_structure import build_structure


class AutoManifestW2Test(unittest.TestCase):
    def test_build_structure_should_merge_vision_with_dom_selector(self) -> None:
        capture: dict[str, object] = {
            "url": "http://localhost:80/scout",
            "route": "/scout",
            "title": "HOOP PUPIL",
            "domElements": [
                {
                    "key": "button-3",
                    "tagName": "button",
                    "role": "button",
                    "label": "开始分析",
                    "text": "开始分析",
                    "selector": "button:has-text(\"开始分析\")",
                    "x": 467,
                    "y": 333,
                    "width": 84,
                    "height": 19,
                },
                {
                    "key": "generic-13",
                    "tagName": "section",
                    "role": "generic",
                    "label": "Hoop Pupil 内容预览",
                    "text": "查看分析链路 动作阶段 投篮落点",
                    "selector": "section:has-text(\"视频动作识别\")",
                    "x": 18,
                    "y": 1200,
                    "width": 1404,
                    "height": 1814,
                },
            ],
        }
        vision: dict[str, object] = {
            "pageSummary": "篮球智能分析平台首页",
            "elements": [
                {
                    "key": "nav_product",
                    "role": "button",
                    "label": "开始分析",
                    "text": "开始分析",
                    "selector": "button:has-text(\"开始分析\")",
                    "source": "generic-2",
                    "confidence": 0.95,
                }
            ],
        }

        result = build_structure(capture, vision)

        self.assertEqual("ok", result["status"])
        self.assertIn("nav-product", result["elements"])
        self.assertEqual("vision+dom", result["elements"]["nav-product"]["source"])
        self.assertEqual(467.0, result["elements"]["nav-product"]["x"])
        self.assertTrue(
            any(item["elementKey"] == "nav-product" for item in result["capabilities"]["buttons"])
        )
        self.assertTrue(
            any(item["elementKey"].startswith("result-content-preview") for item in result["capabilities"]["results"])
        )

    def test_build_structure_should_fallback_to_dom_when_vision_empty(self) -> None:
        capture: dict[str, object] = {
            "url": "http://localhost/ai-video",
            "route": "/ai-video",
            "title": "AI视频生成",
            "domElements": [
                {
                    "key": "upload-area",
                    "tagName": "input",
                    "role": "upload",
                    "label": "上传视频素材",
                    "selector": "[data-testid=\"upload-area\"]",
                },
                {
                    "key": "generate-btn",
                    "tagName": "button",
                    "role": "button",
                    "label": "生成视频",
                    "selector": "button:has-text(\"生成视频\")",
                },
            ],
        }

        result = build_structure(capture, {})

        self.assertEqual("ok", result["status"])
        self.assertEqual(1, len(result["warnings"]))
        self.assertIn("upload-area", result["elements"])
        self.assertTrue(
            any(item["elementKey"] == "upload-area" for item in result["capabilities"]["upload"])
        )
        self.assertTrue(
            any(item["elementKey"] == "generate-btn" for item in result["capabilities"]["buttons"])
        )

    def test_build_structure_should_filter_global_frame_noise(self) -> None:
        capture: dict[str, object] = {
            "url": "http://localhost/basketball/ai-report",
            "route": "/basketball/ai-report",
            "title": "HOOP PUPIL",
            "domElements": [
                {
                    "key": "link-3",
                    "tagName": "a",
                    "role": "link",
                    "label": "首页",
                    "selector": "a:has-text(\"首页\")",
                    "x": 16,
                    "y": 100,
                    "width": 187,
                    "height": 52,
                },
                {
                    "key": "textbox-search",
                    "tagName": "input",
                    "role": "textbox",
                    "label": "搜索页面 / 功能 / 路由",
                    "selector": "input",
                    "x": 401,
                    "y": 19,
                    "width": 272,
                    "height": 39,
                },
                {
                    "key": "generate-button",
                    "tagName": "button",
                    "role": "button",
                    "label": "生成球探报告",
                    "selector": "button:has-text(\"生成球探报告\")",
                    "x": 350,
                    "y": 1193,
                    "width": 168,
                    "height": 42,
                },
            ],
        }

        result = build_structure(capture, {})

        self.assertIn("generate-button", result["elements"])
        self.assertNotIn("link-3", result["elements"])
        self.assertNotIn("textbox-search", result["elements"])
        self.assertEqual(1, len(result["capabilities"]["buttons"]))


if __name__ == "__main__":
    unittest.main()
