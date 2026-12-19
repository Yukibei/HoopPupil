import io
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from PIL import Image

import app.routers.explain_router as explain_router_module


def build_png_bytes(color: tuple[int, int, int]) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (6, 6), color).save(buffer, format="PNG")
    return buffer.getvalue()


class _FakeGenerator:
    def __init__(self) -> None:
        self._call_count = 0

    def generate(self, *, image, method, layer, head, alpha):
        self._call_count += 1
        if self._call_count == 1:
            regions = [
                SimpleNamespace(name="上半身", attention_score=0.82),
                SimpleNamespace(name="左肩", attention_score=0.66),
                SimpleNamespace(name="球衣号码", attention_score=0.58),
            ]
        else:
            regions = [
                SimpleNamespace(name="上半身", attention_score=0.76),
                SimpleNamespace(name="球衣号码", attention_score=0.71),
                SimpleNamespace(name="下肢", attention_score=0.43),
            ]
        return SimpleNamespace(
            overlay_bgr=None,
            top_regions=regions,
            method=method,
            patch_rows=16,
            patch_cols=8,
        )


def _fake_save_heatmap(_heatmap, output_path, label_text="Attention Map"):
    target = Path(output_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(f"saved:{label_text}".encode("utf-8"))
    return target


class ReidExplainCompareRouterTest(unittest.TestCase):
    def setUp(self) -> None:
        self.app = FastAPI()
        self.app.include_router(explain_router_module.router)
        self.client = TestClient(self.app)

    def test_single_explain_route_should_return_image_and_regions_payload(self) -> None:
        original_output_dir = explain_router_module._OUTPUT_DIR
        original_generator = explain_router_module._generator
        with tempfile.TemporaryDirectory() as tmpdir:
            explain_router_module._OUTPUT_DIR = Path(tmpdir)
            explain_router_module._generator = _FakeGenerator()
            try:
                with patch.object(explain_router_module, "save_heatmap", side_effect=_fake_save_heatmap):
                    response = self.client.post(
                        "/reid/explain",
                        files={"file": ("single.png", build_png_bytes((120, 40, 220)), "image/png")},
                    )
            finally:
                explain_router_module._OUTPUT_DIR = original_output_dir
                explain_router_module._generator = original_generator

        self.assertEqual(200, response.status_code)
        payload = response.json()
        self.assertEqual("/reid/explain/image/", payload["image_url"][:20])
        self.assertEqual("rollout", payload["method"])
        self.assertEqual(16, payload["patch_rows"])
        self.assertEqual(8, payload["patch_cols"])
        self.assertEqual("上半身", payload["top_regions"][0]["name"])

    def test_compare_route_should_return_left_right_and_diff_payload(self) -> None:
        original_output_dir = explain_router_module._OUTPUT_DIR
        original_generator = explain_router_module._generator
        with tempfile.TemporaryDirectory() as tmpdir:
            explain_router_module._OUTPUT_DIR = Path(tmpdir)
            explain_router_module._generator = _FakeGenerator()
            try:
                with patch.object(explain_router_module, "save_heatmap", side_effect=_fake_save_heatmap):
                    response = self.client.post(
                        "/reid/explain/compare",
                        files={
                            "left_file": ("left.png", build_png_bytes((180, 10, 10)), "image/png"),
                            "right_file": ("right.png", build_png_bytes((10, 10, 180)), "image/png"),
                        },
                    )
            finally:
                explain_router_module._OUTPUT_DIR = original_output_dir
                explain_router_module._generator = original_generator

        self.assertEqual(200, response.status_code)
        payload = response.json()
        self.assertIn("left", payload)
        self.assertIn("right", payload)
        self.assertIn("diff", payload)
        self.assertTrue(payload["left"]["image_url"].startswith("/reid/explain/image/"))
        self.assertTrue(payload["right"]["image_url"].startswith("/reid/explain/image/"))
        self.assertTrue(payload["diff"]["supports_match"])
        self.assertIn("上半身", payload["diff"]["shared_regions"])
        self.assertIn("左肩", payload["diff"]["left_only_regions"])
        self.assertIn("下肢", payload["diff"]["right_only_regions"])


if __name__ == "__main__":
    unittest.main()

