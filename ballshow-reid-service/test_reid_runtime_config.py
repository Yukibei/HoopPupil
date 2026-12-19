import tempfile
import textwrap
import unittest
from pathlib import Path

from app.config import ModelSettings, RerankSettings, load_settings
from app.reid.runtime.variant_manifest import load_variant_manifest
from app.reid.runtime.rerank_policy import build_rerank_policy
from app.reid.runtime.variant_selector import SUPPORTED_RUNTIME_VARIANTS, resolve_variant_selection


class ReIDRuntimeConfigTest(unittest.TestCase):
    def test_load_settings_should_keep_base_runtime_defaults_compatible(self) -> None:
        config_path = self._write_file(
            "service.yml",
            """
            service:
              host: 0.0.0.0
              port: 8000
            model:
              type: transreid
              repo_root: D:/repo
              config_file: D:/repo/config.yml
              checkpoint: D:/repo/model.pth
            gallery:
              image_dir: D:/gallery
              index_file: D:/data/index.npy
              meta_file: D:/data/meta.json
            """,
        )

        settings = load_settings(config_path)

        self.assertEqual("base", settings.model.variant)
        self.assertEqual("base", settings.model.fallback_variant)
        self.assertIsNone(settings.model.manifest_file)
        self.assertFalse(settings.rerank.enabled)
        self.assertEqual(20, settings.rerank.candidate_top_k)
        self.assertEqual(50, settings.rerank.max_candidate_top_k)

    def test_load_settings_should_parse_manifest_and_rerank_sections(self) -> None:
        config_path = self._write_file(
            "service.yml",
            """
            service:
              host: 0.0.0.0
              port: 8000
            model:
              type: transreid
              variant: base
              fallback_variant: base
              manifest_file: D:/repo/reid-variants.yml
              repo_root: D:/repo
              config_file: D:/repo/config.yml
              checkpoint: D:/repo/model.pth
            rerank:
              enabled: true
              candidate_top_k: 24
              max_candidate_top_k: 40
              k1: 7
              k2: 3
              lambda_value: 0.35
            gallery:
              image_dir: D:/gallery
              index_file: D:/data/index.npy
              meta_file: D:/data/meta.json
            """,
        )

        settings = load_settings(config_path)

        self.assertEqual(Path("D:/repo/reid-variants.yml"), settings.model.manifest_file)
        self.assertTrue(settings.rerank.enabled)
        self.assertEqual(24, settings.rerank.candidate_top_k)
        self.assertEqual(40, settings.rerank.max_candidate_top_k)
        self.assertEqual(7, settings.rerank.k1)
        self.assertEqual(3, settings.rerank.k2)
        self.assertAlmostEqual(0.35, settings.rerank.lambda_value)

    def test_variant_selector_should_keep_inline_base_when_manifest_absent(self) -> None:
        selection = resolve_variant_selection(self._build_model_settings())

        self.assertEqual("base", selection.active_variant)
        self.assertEqual("inline", selection.source)
        self.assertEqual(Path("D:/repo/config.yml"), selection.model_settings.config_file)
        self.assertEqual(Path("D:/repo/model.pth"), selection.model_settings.checkpoint)

    def test_variant_selector_should_overlay_manifest_base_entry(self) -> None:
        manifest_path = self._write_file(
            "variants.yml",
            """
            variants:
              base:
                config_file: configs/base-config.yml
                checkpoint: logs/base-model.pth
                num_classes: 2048
                camera_num: 6
                view_num: 2
                extra_opts:
                  - MODEL.PRETRAIN_PATH
                  - pre_weight/pretrain.pth
            """,
        )
        settings = self._build_model_settings(manifest_file=manifest_path)

        selection = resolve_variant_selection(settings)

        self.assertEqual("base", selection.active_variant)
        self.assertEqual("manifest", selection.source)
        self.assertEqual(Path("D:/repo/configs/base-config.yml"), selection.model_settings.config_file)
        self.assertEqual(Path("D:/repo/logs/base-model.pth"), selection.model_settings.checkpoint)
        self.assertEqual(2048, selection.model_settings.num_classes)
        self.assertEqual(6, selection.model_settings.camera_num)
        self.assertEqual(2, selection.model_settings.view_num)
        self.assertEqual(
            ["MODEL.PRETRAIN_PATH", str(Path("D:/repo/pre_weight/pretrain.pth").resolve())],
            selection.model_settings.extra_opts,
        )

    def test_variant_selector_should_allow_oaa_variant_from_manifest(self) -> None:
        manifest_path = self._write_file(
            "variants.yml",
            """
            variants:
              base:
                config_file: configs/base-config.yml
                checkpoint: logs/base-model.pth
              oaa:
                config_file: configs/oaa-config.yml
                checkpoint: logs/oaa-model.pth
                num_classes: 4096
                camera_num: 8
            """,
        )
        settings = self._build_model_settings(
            variant="oaa",
            fallback_variant="base",
            manifest_file=manifest_path,
        )

        selection = resolve_variant_selection(settings)

        self.assertEqual("oaa", selection.requested_variant)
        self.assertEqual("oaa", selection.active_variant)
        self.assertEqual("base", selection.fallback_variant)
        self.assertEqual(Path("D:/repo/configs/oaa-config.yml"), selection.model_settings.config_file)
        self.assertEqual(Path("D:/repo/logs/oaa-model.pth"), selection.model_settings.checkpoint)
        self.assertEqual(4096, selection.model_settings.num_classes)
        self.assertEqual(8, selection.model_settings.camera_num)

    def test_variant_selector_should_allow_m2_candidate_variants_from_manifest(self) -> None:
        manifest_path = self._write_file(
            "variants.yml",
            """
            variants:
              base:
                config_file: configs/base-config.yml
                checkpoint: logs/base-model.pth
              oaa_jersey:
                config_file: configs/oaa-jersey-config.yml
                checkpoint: logs/oaa-jersey-model.pth
              final_motion:
                config_file: configs/final-motion-config.yml
                checkpoint: logs/final-motion-model.pth
            """,
        )

        cases = [
            ("oaa_jersey", Path("D:/repo/configs/oaa-jersey-config.yml"), Path("D:/repo/logs/oaa-jersey-model.pth")),
            ("final_motion", Path("D:/repo/configs/final-motion-config.yml"), Path("D:/repo/logs/final-motion-model.pth")),
        ]

        for variant, expected_config, expected_checkpoint in cases:
            with self.subTest(variant=variant):
                settings = self._build_model_settings(
                    variant=variant,
                    fallback_variant="base",
                    manifest_file=manifest_path,
                )
                selection = resolve_variant_selection(settings)
                self.assertEqual(variant, selection.requested_variant)
                self.assertEqual(variant, selection.active_variant)
                self.assertEqual(expected_config, selection.model_settings.config_file)
                self.assertEqual(expected_checkpoint, selection.model_settings.checkpoint)

    def test_repository_manifest_should_cover_all_supported_runtime_variants(self) -> None:
        manifest = load_variant_manifest(Path(__file__).resolve().parent / "configs" / "reid-variants.yml")

        self.assertEqual(set(SUPPORTED_RUNTIME_VARIANTS), set(manifest.entries))

    def test_variant_selector_should_not_fallback_to_base_when_oaa_manifest_entry_missing(self) -> None:
        manifest_path = self._write_file(
            "variants.yml",
            """
            variants:
              base:
                config_file: configs/base-config.yml
                checkpoint: logs/base-model.pth
            """,
        )
        settings = self._build_model_settings(
            variant="oaa",
            fallback_variant="base",
            manifest_file=manifest_path,
        )

        with self.assertRaisesRegex(ValueError, "Variant 'oaa' is not defined"):
            resolve_variant_selection(settings)

    def test_rerank_policy_should_cap_internal_candidate_depth(self) -> None:
        policy = build_rerank_policy(
            RerankSettings(
                enabled=True,
                candidate_top_k=20,
                max_candidate_top_k=50,
                k1=6,
                k2=2,
                lambda_value=0.5,
            )
        )

        self.assertTrue(policy.enabled)
        self.assertEqual(20, policy.resolve_search_top_k(10))
        self.assertEqual(30, policy.resolve_search_top_k(30))
        self.assertEqual(50, policy.resolve_search_top_k(80))

    def _build_model_settings(
        self,
        *,
        variant: str = "base",
        fallback_variant: str = "base",
        manifest_file: Path | None = None,
    ) -> ModelSettings:
        return ModelSettings(
            type="transreid",
            repo_root=Path("D:/repo"),
            config_file=Path("D:/repo/config.yml"),
            checkpoint=Path("D:/repo/model.pth"),
            device="cpu",
            num_classes=1024,
            camera_num=4,
            view_num=1,
            query_camid=0,
            query_viewid=0,
            extra_opts=[],
            variant=variant,
            fallback_variant=fallback_variant,
            manifest_file=manifest_file,
        )

    def _write_file(self, name: str, content: str) -> Path:
        temp_dir = getattr(self, "_temp_dir", None)
        if temp_dir is None:
            temp_dir = tempfile.TemporaryDirectory()
            self.addCleanup(temp_dir.cleanup)
            self._temp_dir = temp_dir
        path = Path(temp_dir.name) / name
        path.write_text(textwrap.dedent(content).strip() + "\n", encoding="utf-8")
        return path


if __name__ == "__main__":
    unittest.main()
