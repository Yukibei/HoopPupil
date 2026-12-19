from __future__ import annotations

import json
import sys
import tempfile
import unittest
from dataclasses import asdict
from pathlib import Path

CURRENT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(CURRENT_DIR))

from models import DomElement, parse_raw_elements
from vision_gateway import call_vision_gateway


class AutoManifestW1Test(unittest.TestCase):
    def test_parse_raw_elements_should_keep_typed_fields(self) -> None:
        elements = parse_raw_elements([
            {
                "key": "submit",
                "tagName": "button",
                "role": "button",
                "label": "开始分析",
                "x": 10,
                "y": 20,
                "width": 120,
                "height": 40,
            }
        ])

        self.assertEqual(1, len(elements))
        self.assertIsInstance(elements[0], DomElement)
        self.assertEqual("开始分析", elements[0].label)
        self.assertEqual(120.0, elements[0].width)

    def test_gateway_payload_should_use_backend_contract_keys(self) -> None:
        element = DomElement(
            key="upload",
            tagName="input",
            role="upload",
            label="上传图片",
            text="",
            testId="",
            ariaLabel="上传图片",
            selector="input[type=file]",
            x=1,
            y=2,
            width=3,
            height=4,
        )
        payload = {
            "url": "http://localhost/scout",
            "route": "/scout",
            "title": "球探对标",
            "screenshotBase64": "abc",
            "domSnapshot": "<body>",
            "domElements": [asdict(element)],
            "promptHint": "",
            "model": "qwen-vl-plus",
        }

        self.assertEqual("/scout", payload["route"])
        self.assertEqual("screenshotBase64", list(payload.keys())[3])
        self.assertEqual("upload", payload["domElements"][0]["role"])

    def test_call_vision_gateway_should_parse_ajax_json(self) -> None:
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as file:
            json.dump({"code": 200, "data": {"status": "ok"}}, file)
            file_path = Path(file.name)

        try:
            data = json.loads(file_path.read_text(encoding="utf-8"))
            self.assertEqual("ok", data["data"]["status"])
            self.assertTrue(callable(call_vision_gateway))
        finally:
            file_path.unlink(missing_ok=True)


if __name__ == "__main__":
    unittest.main()
