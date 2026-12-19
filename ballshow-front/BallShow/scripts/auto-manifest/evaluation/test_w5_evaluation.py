from __future__ import annotations

import sys
import unittest
from pathlib import Path

CURRENT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(CURRENT_DIR))

from ground_truth import SAMPLES
from scoring import FIELD_NAMES, list_f1, score_sample, text_similarity


class AutoManifestW5EvaluationTest(unittest.TestCase):
    def test_text_similarity_should_handle_chinese_spacing(self) -> None:
        self.assertGreater(text_similarity("AI球探报告", "AI 球探报告"), 0.95)

    def test_list_f1_should_reward_semantic_overlap(self) -> None:
        score = list_f1(["球探报告", "生成报告"], ["AI报告", "生成球探报告"])
        self.assertGreater(score, 0.4)

    def test_score_sample_should_emit_all_13_fields(self) -> None:
        truth = SAMPLES[0]
        manifest = {
            "pageKey": truth.page_key,
            "route": truth.route,
            "title": truth.title,
            "description": truth.description,
            "intentTags": list(truth.intent_tags),
            "parentPageKey": truth.parent_page_key,
            "setupSteps": [{"action": action} for action in truth.setup_actions],
            "elements": {
                "upload-area": {"role": "upload", "label": "上传球员图片"},
                "search-button": {"role": "button", "label": "开始检索"},
            },
            "capabilities": {
                "upload": [{"elementKey": "upload-area"}],
                "forms": [],
                "buttons": [{"elementKey": "search-button"}],
                "results": [],
            },
            "scripts": [{"steps": [{"action": "navigate"}, {"action": "trigger_button", "payload": {"buttonKey": "search-button"}}]}],
            "inputSchema": {"required": ["image"], "optional": ["topK"]},
            "outputSchema": {"fields": ["playerName"]},
            "riskLevel": truth.risk_level,
            "requiresConfirm": truth.requires_confirm,
        }

        result = score_sample(truth, manifest)

        self.assertEqual(set(FIELD_NAMES), set(result.scores.keys()))
        self.assertEqual(13, len(result.scores))
        self.assertEqual(1.0, result.scores["pageKey"])
        self.assertEqual(1.0, result.scores["route"])


if __name__ == "__main__":
    unittest.main()
