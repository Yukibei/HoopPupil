from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

CURRENT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(CURRENT_DIR))

from generator import generate, infer_page_key


def sample_w2(url: str, route: str) -> dict[str, object]:
    return {
        "status": "ok",
        "url": url,
        "route": route,
        "title": "HOOP PUPIL",
        "pageSummary": "",
        "elements": {
            "link-report-scout": {"role": "link", "label": "球探报告", "selector": "a:has-text('球探报告')"},
            "button-chat": {"role": "button", "label": "聊天消息", "selector": "button"},
            "upload-area": {"role": "upload", "label": "上传素材", "selector": "[data-testid='upload']"},
            "submit-btn": {"role": "button", "label": "开始分析", "selector": "button"},
            "result-area": {"role": "result", "label": "结果区域", "selector": "[data-testid='result']"},
        },
        "capabilities": {
            "upload": [{"elementKey": "upload-area", "label": "上传素材", "action": "upload_user_asset", "confidence": 0.9}],
            "forms": [],
            "buttons": [
                {"elementKey": "link-report-scout", "label": "球探报告", "action": "trigger_button", "confidence": 0.9},
                {"elementKey": "button-chat", "label": "聊天消息", "action": "trigger_button", "confidence": 0.9},
                {"elementKey": "submit-btn", "label": "开始分析", "action": "trigger_button", "confidence": 0.9},
            ],
            "results": [{"elementKey": "result-area", "label": "结果区域", "action": "read_result_summary", "confidence": 0.8}],
        },
        "confidence": {"elements": 0.85, "capabilities": 0.8},
        "warnings": [],
        "errors": [],
    }


class AutoManifestW3Test(unittest.TestCase):
    def test_infer_page_key_should_follow_url_manifest_decision(self) -> None:
        self.assertEqual(
            "reid-image-search",
            infer_page_key("/reid/smart-search", "http://localhost:80/reid/smart-search?mode=image"),
        )
        self.assertEqual(
            "shoe-verify",
            infer_page_key("/lifestyle/market", "http://localhost:80/lifestyle/market?tab=verify"),
        )

    def test_generate_should_write_valid_manifest_artifacts(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            result = generate(sample_w2("http://localhost:80/ai-pose/scout", "/ai-pose/scout"), output_dir=Path(temp_dir))

            self.assertEqual("ok", result["status"])
            self.assertEqual("scout", result["manifest"]["pageKey"])
            self.assertEqual("/ai-pose/scout", result["manifest"]["route"])
            self.assertIn("description", result["manifest"])
            self.assertTrue(result["manifest"]["scripts"][0]["steps"])
            self.assertTrue(Path(result["manifestFilePath"]).exists())

    def test_generate_should_not_pick_navigation_link_as_trigger_button(self) -> None:
        result = generate(sample_w2("http://localhost:80/ai-pose/scout", "/ai-pose/scout"))
        trigger_steps = [
            step for step in result["manifest"]["scripts"][0]["steps"] if step["action"] == "trigger_button"
        ]

        self.assertEqual("submit-btn", trigger_steps[0]["payload"]["buttonKey"])

    def test_generate_should_prefer_start_button_over_mode_selector(self) -> None:
        w2 = sample_w2("http://localhost:80/reid/smart-search?mode=image", "/reid/smart-search")
        w2["elements"] = {
            "button-image": {"role": "button", "label": "图片检索", "selector": "button"},
            "search-button": {"role": "button", "label": "开始检索", "selector": "button"},
        }
        w2["capabilities"] = {
            "upload": [],
            "forms": [],
            "buttons": [
                {"elementKey": "button-image", "label": "图片检索", "action": "trigger_button", "confidence": 0.9},
                {"elementKey": "search-button", "label": "开始检索", "action": "trigger_button", "confidence": 0.9},
            ],
            "results": [],
        }

        result = generate(w2)
        trigger_steps = [
            step for step in result["manifest"]["scripts"][0]["steps"] if step["action"] == "trigger_button"
        ]

        self.assertEqual("search-button", trigger_steps[0]["payload"]["buttonKey"])


if __name__ == "__main__":
    unittest.main()
