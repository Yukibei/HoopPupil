from __future__ import annotations

import inspect
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
from typing import Callable
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.adapters.transreid import TransReIDAdapter
from app.config import load_settings
from app.reid.runtime.variant_selector import resolve_variant_selection
import app.routers.explain_router as explain_router_module
from scripts.reid_guard.common import SCENARIOS, VariantScenario, assert_true, build_png_bytes, with_runtime_assets


class FakeGenerator:
    def __init__(self, scenario_name: str) -> None:
        self.scenario_name = scenario_name
        self.call_count = 0

    def generate(self, *, image, method, layer, head, alpha):
        self.call_count += 1
        if self.call_count == 1:
            regions = [
                SimpleNamespace(name=f"{self.scenario_name}_torso", attention_score=0.82),
                SimpleNamespace(name=f"{self.scenario_name}_left_shoulder", attention_score=0.66),
                SimpleNamespace(name=f"{self.scenario_name}_jersey_number", attention_score=0.58),
            ]
        else:
            regions = [
                SimpleNamespace(name=f"{self.scenario_name}_torso", attention_score=0.79),
                SimpleNamespace(name=f"{self.scenario_name}_jersey_number", attention_score=0.69),
                SimpleNamespace(name=f"{self.scenario_name}_lower_body", attention_score=0.43),
            ]
        return SimpleNamespace(
            overlay_bgr=None,
            top_regions=regions,
            method=method,
            patch_rows=16,
            patch_cols=8,
        )


def fake_save_heatmap(_heatmap, output_path, label_text="Attention Map"):
    target = Path(output_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(f"saved:{label_text}".encode("utf-8"))
    return target


def build_client() -> TestClient:
    app = FastAPI()
    app.include_router(explain_router_module.router)
    return TestClient(app)


def build_variant_adapter(config_path: Path):
    settings = load_settings(config_path)
    selection = resolve_variant_selection(settings.model)
    adapter = TransReIDAdapter.__new__(TransReIDAdapter)
    adapter.settings = selection.model_settings
    return adapter, selection

def with_initialized_generator(scenario: VariantScenario, config_path: Path, callback: Callable[[], None]) -> None:
    original_output_dir = explain_router_module._OUTPUT_DIR
    original_generator = explain_router_module._generator
    adapter, selection = build_variant_adapter(config_path)

    with tempfile.TemporaryDirectory() as tmpdir:
        explain_router_module._OUTPUT_DIR = Path(tmpdir)
        fake_generator = FakeGenerator(scenario.name)
        with patch.object(explain_router_module, "AttentionMapGenerator", return_value=fake_generator):
            enabled = explain_router_module.init_explain_module(adapter)
        try:
            assert_true(enabled is True, f"{scenario.name} explain module should initialize")
            assert_true(selection.active_variant == scenario.name, f"{scenario.name} should resolve matching active variant")
            callback()
        finally:
            explain_router_module.cleanup_explain_module()
            explain_router_module._OUTPUT_DIR = original_output_dir
            explain_router_module._generator = original_generator


def check_signature_governance() -> None:
    explain_params = inspect.signature(explain_router_module.explain_reid).parameters
    compare_params = inspect.signature(explain_router_module.explain_reid_compare).parameters
    assert_true(tuple(explain_params.keys()) == ("file", "method", "layer", "head", "alpha"), "/reid/explain should keep base params only")
    assert_true(tuple(compare_params.keys()) == ("left_file", "right_file", "method", "layer", "head", "alpha"), "/reid/explain/compare should keep base params only")
    assert_true("variant" not in explain_params and "variant" not in compare_params, "explain routes must not expose request-level variant")
    assert_true("enable_oaa" not in explain_params and "enable_oaa" not in compare_params, "explain routes must not expose request-level enable_oaa")
    assert_true("enable_rerank" not in explain_params and "enable_rerank" not in compare_params, "explain routes must not expose request-level enable_rerank")


def check_init_guard() -> None:
    original_generator = explain_router_module._generator
    try:
        explain_router_module._generator = None
        assert_true(explain_router_module.init_explain_module(object()) is False, "non-transreid adapters should not enable explainability")
        assert_true(explain_router_module._generator is None, "generator should remain empty for non-transreid adapters")
    finally:
        explain_router_module._generator = original_generator
    def run_check(_manifest_path: Path, config_paths: dict[str, Path]) -> None:
        for scenario in SCENARIOS:
            with_initialized_generator(scenario, config_paths[scenario.name], lambda: None)
    with_runtime_assets(run_check)


def check_generator_unavailable_guard() -> None:
    client = build_client()
    original_output_dir = explain_router_module._OUTPUT_DIR
    original_generator = explain_router_module._generator
    with tempfile.TemporaryDirectory() as tmpdir:
        explain_router_module._OUTPUT_DIR = Path(tmpdir)
        explain_router_module._generator = None
        try:
            response = client.post("/reid/explain", files={"file": ("single.png", build_png_bytes(), "image/png")})
            assert_true(response.status_code == 503, "/reid/explain should return 503 when generator is unavailable")
        finally:
            explain_router_module._OUTPUT_DIR = original_output_dir
            explain_router_module._generator = original_generator


def check_all_variant_routes() -> None:
    client = build_client()
    def run_check(config_paths: dict[str, Path]) -> None:
        for scenario in SCENARIOS:
            def route_check() -> None:
                with patch.object(explain_router_module, "save_heatmap", side_effect=fake_save_heatmap):
                    explain_response = client.post(
                        "/reid/explain",
                        data={"variant": scenario.request_override, "enable_oaa": "1", "enable_rerank": "1"},
                        files={"file": ("single.png", build_png_bytes(), "image/png")},
                    )
                    explain_router_module._generator = FakeGenerator(scenario.name)
                    compare_response = client.post(
                        "/reid/explain/compare",
                        data={"variant": scenario.request_override, "enable_oaa": "1", "enable_rerank": "1"},
                        files={
                            "left_file": ("left.png", build_png_bytes((180, 10, 10)), "image/png"),
                            "right_file": ("right.png", build_png_bytes((10, 10, 180)), "image/png"),
                        },
                    )

                explain_payload = explain_response.json()
                compare_payload = compare_response.json()
                assert_true(explain_response.status_code == 200, f"{scenario.name} /reid/explain should pass")
                assert_true(compare_response.status_code == 200, f"{scenario.name} /reid/explain/compare should pass")
                assert_true(explain_payload["top_regions"][0]["name"] == f"{scenario.name}_torso", f"{scenario.name} explain should ignore request-level variant flags")
                assert_true(explain_payload["image_url"].startswith("/reid/explain/image/"), f"{scenario.name} explain image route changed")
                assert_true(compare_payload["left"]["image_url"].startswith("/reid/explain/image/"), f"{scenario.name} compare left image route changed")
                assert_true(compare_payload["right"]["image_url"].startswith("/reid/explain/image/"), f"{scenario.name} compare right image route changed")
                assert_true(f"{scenario.name}_torso" in compare_payload["diff"]["shared_regions"], f"{scenario.name} compare should keep shared evidence")
                assert_true(f"{scenario.name}_left_shoulder" in compare_payload["diff"]["left_only_regions"], f"{scenario.name} compare should keep left-only evidence")
                assert_true(f"{scenario.name}_lower_body" in compare_payload["diff"]["right_only_regions"], f"{scenario.name} compare should keep right-only evidence")

            with_initialized_generator(scenario, config_paths[scenario.name], route_check)

    with_runtime_assets(lambda _manifest_path, config_paths: run_check(config_paths))


def check_upload_validation() -> None:
    client = build_client()
    def run_check(_manifest_path: Path, config_paths: dict[str, Path]) -> None:
        scenario = SCENARIOS[0]
        def validation_check() -> None:
            response = client.post("/reid/explain", files={"file": ("single.gif", build_png_bytes(), "image/gif")})
            assert_true(response.status_code == 400, "/reid/explain should reject unsupported suffixes")
        with_initialized_generator(scenario, config_paths[scenario.name], validation_check)
    with_runtime_assets(run_check)


def main() -> None:
    checks: list[tuple[str, Callable[[], None]]] = [
        ("signature governance", check_signature_governance),
        ("init guard", check_init_guard),
        ("generator unavailable guard", check_generator_unavailable_guard),
        ("all variant explain routes", check_all_variant_routes),
        ("upload validation", check_upload_validation),
    ]
    failures: list[str] = []

    for name, callback in checks:
        try:
            callback()
            print(f"[ok] {name}")
        except Exception as exc:  # pragma: no cover - guard script exit path
            failures.append(f"{name}: {exc}")
            print(f"[fail] {name}: {exc}")

    if failures:
        raise SystemExit("\n".join(failures))

    print("[done] reid explain compatibility guard passed")


if __name__ == "__main__":
    main()
