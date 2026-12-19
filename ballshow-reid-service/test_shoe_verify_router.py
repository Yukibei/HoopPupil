import os
import unittest
from unittest import mock

from app.llm.dashscope_adapter import DashScopeAdapter
from app.verify import shoe_verify_router


class ShoeVerifyConfigTest(unittest.TestCase):
    def test_uses_provider_default_base_url_instead_of_generic_llm_base_url(self):
        with mock.patch.dict(
            os.environ,
            {
                "LLM_BASE_URL": "https://open.bigmodel.cn/api/paas/v4",
                "LLM_API_KEY": "test-key",
            },
            clear=True,
        ):
            config = shoe_verify_router._resolve_verify_llm_config()

        self.assertEqual(config["provider"], "dashscope")
        self.assertEqual(config["model"], "qwen-vl-max-latest")
        self.assertEqual(config["base_url"], "https://dashscope.aliyuncs.com/compatible-mode/v1")
        self.assertEqual(config["api_key"], "test-key")

    def test_explicit_shoe_verify_settings_take_priority(self):
        with mock.patch.dict(
            os.environ,
            {
                "LLM_BASE_URL": "https://open.bigmodel.cn/api/paas/v4",
                "LLM_API_KEY": "generic-key",
                "SHOE_VERIFY_LLM_PROVIDER": "openai_compat",
                "SHOE_VERIFY_LLM_BASE_URL": "https://dashscope.aliyuncs.com/compatible-mode/v1",
                "SHOE_VERIFY_LLM_MODEL": "qwen-vl-max-latest",
                "SHOE_VERIFY_LLM_API_KEY": "shoe-key",
            },
            clear=True,
        ):
            config = shoe_verify_router._resolve_verify_llm_config()

        self.assertEqual(config["provider"], "openai_compat")
        self.assertEqual(config["base_url"], "https://dashscope.aliyuncs.com/compatible-mode/v1")
        self.assertEqual(config["model"], "qwen-vl-max-latest")
        self.assertEqual(config["api_key"], "shoe-key")

    def test_parse_llm_response_keeps_professional_identification_fields(self):
        raw = """
        {
          "verdict": "real",
          "confidence": 93,
          "brand": "Nike",
          "series": "Kobe",
          "model": "Kobe 6 Protro",
          "styleName": "Nike Kobe 6 Protro Grinch",
          "colorway": "Green Apple/Volt/Crimson",
          "styleCode": "CW2190-300",
          "styleConfidence": 91,
          "styleSummary": "从鞋身比例、蛇鳞鞋面和中底轮廓看，基本可识别为 Kobe 6 Protro Grinch。",
          "authenticitySummary": "AI 将上传实物与该款正品公开特征进行比对后，当前更倾向于正品。",
          "referencePoints": ["正品常见蛇鳞压纹层次清晰", "鞋底纹路分区完整"],
          "observedHighlights": ["上传图中鞋面鳞片纹理连续", "Swoosh 位置与比例正常"],
          "riskPoints": ["后跟钢印区域未展示"],
          "features": [
            {"name": "鞋底纹路", "score": 90},
            {"name": "缝线工艺", "score": 92},
            {"name": "材质质感", "score": 94},
            {"name": "Logo标识", "score": 93},
            {"name": "色差分析", "score": 91},
            {"name": "鞋型轮廓", "score": 95}
          ],
          "remark": "多角度特征与目标鞋款正品细节基本一致。"
        }
        """

        result = shoe_verify_router._parse_llm_response(raw)

        self.assertEqual(result["brand"], "Nike")
        self.assertEqual(result["styleName"], "Nike Kobe 6 Protro Grinch")
        self.assertEqual(result["styleCode"], "CW2190-300")
        self.assertEqual(result["styleConfidence"], 91)
        self.assertEqual(result["referencePoints"], ["正品常见蛇鳞压纹层次清晰", "鞋底纹路分区完整"])
        self.assertEqual(result["observedHighlights"], ["上传图中鞋面鳞片纹理连续", "Swoosh 位置与比例正常"])
        self.assertEqual(result["riskPoints"], ["后跟钢印区域未展示"])

    def test_catalog_label_parsing_and_brand_inference(self):
        self.assertEqual(
            shoe_verify_router._strip_catalog_prefix("鞋款 10 Nike GT Hustle 2 白橙"),
            "Nike GT Hustle 2 白橙",
        )
        self.assertEqual(
            shoe_verify_router._infer_brand("Nike GT Hustle 2 白橙"),
            "Nike",
        )
        self.assertEqual(
            shoe_verify_router._infer_brand("Air Jordan 28 黑武士夜光款"),
            "Jordan",
        )

    def test_parse_candidate_response_filters_unknown_labels(self):
        raw = """
        {
          "candidates": [
            {"label": "鞋款 10 Nike GT Hustle 2 白橙", "reason": "鞋型接近"},
            {"label": "不存在的鞋款", "reason": "无效"},
            {"label": "鞋款 4 Air Jordan 28 黑武士夜光款", "reason": "中底轮廓接近"}
          ]
        }
        """

        result = shoe_verify_router._parse_candidate_response(
            raw,
            {
                "鞋款 10 Nike GT Hustle 2 白橙",
                "鞋款 4 Air Jordan 28 黑武士夜光款",
            },
        )

        self.assertEqual(
            result,
            [
                "鞋款 10 Nike GT Hustle 2 白橙",
                "鞋款 4 Air Jordan 28 黑武士夜光款",
            ],
        )

    def test_dashscope_multimodal_content_puts_images_before_text(self):
        content = DashScopeAdapter._build_content("test prompt", ["img-a", "img-b"])
        self.assertEqual(
            content,
            [
                {"type": "image_url", "image_url": {"url": "img-a"}},
                {"type": "image_url", "image_url": {"url": "img-b"}},
                {"type": "text", "text": "test prompt"},
            ],
        )

    def test_catalog_identification_prompt_contains_reference_image_order(self):
        prompt = shoe_verify_router._build_catalog_identification_prompt(
            [
                {"label": "鞋款 1 科比 6 代 青蜂侠", "brand": "Nike", "styleName": "Nike Kobe 6 Protro Grinch"},
                {"label": "鞋款 4 Air Jordan 28 黑武士夜光款", "brand": "Jordan", "styleName": "Air Jordan 28 黑武士夜光款"},
            ],
            upload_count=3,
        )

        self.assertIn("前 3 张图片是用户上传图", prompt)
        self.assertIn("参考图 4 对应：鞋款 1 科比 6 代 青蜂侠", prompt)
        self.assertIn("参考图 5 对应：鞋款 4 Air Jordan 28 黑武士夜光款", prompt)

if __name__ == "__main__":
    unittest.main()
