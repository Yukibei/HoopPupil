import unittest
from pathlib import Path
import tempfile
import textwrap

from app import bootstrap
from app.config import AppSettings, GallerySettings, ModelSettings, RerankSettings, ServiceSettings
from app.reid.runtime.variant_selector import SUPPORTED_RUNTIME_VARIANTS


class BootstrapRuntimeTest(unittest.TestCase):
    def test_initialize_runtime_should_keep_verify_service_alive_when_reid_init_fails(self):
        settings = self._build_settings()

        state = bootstrap.initialize_runtime(
            settings=settings,
            build_adapter=lambda _model_settings: (_ for _ in ()).throw(RuntimeError("oom")),
            load_gallery=lambda: object(),
        )

        self.assertIs(settings, state["settings"])
        self.assertIsNone(state["adapter"])
        self.assertIsNone(state["gallery_index"])
        self.assertFalse(state["reid_ready"])
        self.assertEqual("base", state["variant_selection"].active_variant)
        self.assertFalse(state["rerank_policy"].enabled)
        self.assertFalse(state["startup_fallback_applied"])

    def test_initialize_runtime_should_fallback_to_base_during_startup_when_candidate_variant_init_fails(self):
        settings = self._build_settings(variant="oaa_jersey", fallback_variant="base")
        attempted_variants: list[str] = []

        def build_adapter(model_settings):
            attempted_variants.append(model_settings.variant)
            if model_settings.variant == "oaa_jersey":
                raise RuntimeError("candidate init failed")
            return object()

        state = bootstrap.initialize_runtime(
            settings=settings,
            build_adapter=build_adapter,
            load_gallery=lambda: "gallery",
        )

        self.assertTrue(state["reid_ready"])
        self.assertEqual(["oaa_jersey", "base"], attempted_variants)
        self.assertEqual("oaa_jersey", state["variant_selection"].requested_variant)
        self.assertEqual("base", state["variant_selection"].active_variant)
        self.assertTrue(state["startup_fallback_applied"])
        self.assertEqual("gallery", state["gallery_index"])

    def test_initialize_runtime_should_fallback_to_base_when_candidate_variant_missing_in_manifest(self):
        manifest_path = self._write_file(
            "reid-variants.yml",
            """
            variants:
              base:
                config_file: configs/base-config.yml
                checkpoint: logs/base-model.pth
            """,
        )
        settings = self._build_settings(
            variant="final_motion",
            fallback_variant="base",
            manifest_file=manifest_path,
        )
        attempted_variants: list[str] = []

        def build_adapter(model_settings):
            attempted_variants.append(model_settings.variant)
            return object()

        state = bootstrap.initialize_runtime(
            settings=settings,
            build_adapter=build_adapter,
            load_gallery=lambda: "gallery",
        )

        self.assertTrue(state["reid_ready"])
        self.assertEqual(["base"], attempted_variants)
        self.assertEqual("final_motion", state["variant_selection"].requested_variant)
        self.assertEqual("base", state["variant_selection"].active_variant)
        self.assertTrue(state["startup_fallback_applied"])

    def test_initialize_runtime_should_fallback_to_base_for_all_non_base_variants_during_startup(self):
        for variant in SUPPORTED_RUNTIME_VARIANTS:
            if variant == "base":
                continue
            with self.subTest(variant=variant):
                settings = self._build_settings(variant=variant, fallback_variant="base")
                attempted_variants: list[str] = []

                def build_adapter(model_settings):
                    attempted_variants.append(model_settings.variant)
                    if model_settings.variant != "base":
                        raise RuntimeError("candidate init failed")
                    return object()

                state = bootstrap.initialize_runtime(
                    settings=settings,
                    build_adapter=build_adapter,
                    load_gallery=lambda: "gallery",
                )

                self.assertTrue(state["reid_ready"])
                self.assertEqual([variant, "base"], attempted_variants)
                self.assertEqual(variant, state["variant_selection"].requested_variant)
                self.assertEqual("base", state["variant_selection"].active_variant)
                self.assertTrue(state["startup_fallback_applied"])

    def _build_settings(
        self,
        *,
        variant: str = "base",
        fallback_variant: str = "base",
        manifest_file: Path | None = None,
    ) -> AppSettings:
        return AppSettings(
            service=ServiceSettings(),
            model=ModelSettings(
                type="transreid",
                repo_root=Path("D:/repo"),
                config_file=Path("D:/repo/config.yml"),
                checkpoint=Path("D:/repo/model.pth"),
                device="cpu",
                num_classes=0,
                camera_num=0,
                variant=variant,
                fallback_variant=fallback_variant,
                manifest_file=manifest_file,
            ),
            gallery=GallerySettings(
                image_dir=Path("D:/gallery"),
                index_file=Path("D:/gallery/index.npy"),
                meta_file=Path("D:/gallery/meta.json"),
            ),
            rerank=RerankSettings(),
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
