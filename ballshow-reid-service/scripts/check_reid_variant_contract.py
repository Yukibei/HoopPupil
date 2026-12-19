from __future__ import annotations

import inspect
import os
import sys
from pathlib import Path
from typing import Callable
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import app.bootstrap as bootstrap_module
import app.main as main_module
from app.reid.runtime.variant_selector import resolve_variant_selection
from scripts.reid_guard.common import (
    SCENARIOS,
    STARTUP_FALLBACK_VARIANT,
    VariantScenario,
    assert_true,
    build_png_bytes,
    with_runtime_assets,
)


class FakeAdapter:
    model_name = "transreid"

    def extract_features(self, _images):
        return [[0.15, 0.85]]


class FakeGalleryIndex:
    def __init__(self, active_variant: str) -> None:
        self.active_variant = active_variant

    def search(self, _feature, top_k: int):
        return [{"img_id": f"{self.active_variant}_sample_{index + 1}.jpg", "score": 0.9 - index * 0.1} for index in range(top_k)]


def build_client() -> TestClient:
    app = FastAPI()
    app.add_api_route("/health", main_module.health, methods=["GET"])
    app.add_api_route("/reid/query", main_module.query, methods=["POST"])
    return TestClient(app)


def with_app_state(temp_state: dict[str, object], callback: Callable[[], None]) -> None:
    original_state = dict(main_module.app_state)
    main_module.app_state.clear()
    main_module.app_state.update(temp_state)
    try:
        callback()
    finally:
        main_module.app_state.clear()
        main_module.app_state.update(original_state)


def initialize_runtime_state(settings, *, gallery_variant: str, fail_variant: str | None = None):
    attempts: list[str] = []
    captured_settings: list[object] = []

    def fake_build_adapter(model_settings):
        attempts.append(model_settings.variant)
        captured_settings.append(model_settings)
        if model_settings.variant == fail_variant:
            raise RuntimeError(f"{fail_variant} init failed")
        return FakeAdapter()

    state = bootstrap_module.initialize_runtime(
        settings=settings,
        build_adapter=fake_build_adapter,
        load_gallery=lambda: FakeGalleryIndex(gallery_variant),
    )
    return state, attempts, captured_settings[-1] if captured_settings else None


def assert_selection_matches(scenario: VariantScenario, selection) -> None:
    assert_true(selection.requested_variant == scenario.name, f"{scenario.name} should keep requested variant")
    assert_true(selection.active_variant == scenario.name, f"{scenario.name} should activate matching variant")
    assert_true(selection.fallback_variant == STARTUP_FALLBACK_VARIANT, f"{scenario.name} should keep fallback base")
    assert_true(selection.source == "manifest", f"{scenario.name} should resolve through manifest")
    assert_true(selection.model_settings.config_file.name == scenario.config_name, f"{scenario.name} should use manifest config")
    assert_true(selection.model_settings.checkpoint.name == scenario.checkpoint_name, f"{scenario.name} should use manifest checkpoint")


def assert_health_and_query_contract(client: TestClient, *, expected_variant: str, request_override: str, png_bytes: bytes) -> None:
    health_response = client.get("/health")
    health_payload = health_response.json()
    assert_true(health_response.status_code == 200, f"{expected_variant} /health should respond 200")
    assert_true(set(health_payload.keys()) == {"status", "model", "reidReady"}, f"{expected_variant} /health contract keys changed")
    assert_true(health_payload["status"] == "ok", f"{expected_variant} /health status should stay ok")
    assert_true(health_payload["model"] == "transreid", f"{expected_variant} /health model contract changed")
    assert_true(health_payload["reidReady"] is True, f"{expected_variant} /health should report ready")
    query_response = client.post(
        "/reid/query",
        data={"top_k": "2", "variant": request_override, "enable_oaa": "1", "enable_rerank": "1"},
        files={"file": ("query.png", png_bytes, "image/png")},
    )
    payload = query_response.json()
    assert_true(query_response.status_code == 200, f"{expected_variant} /reid/query smoke should pass")
    assert_true(set(payload.keys()) == {"results", "cost_ms"}, f"{expected_variant} /reid/query response keys changed")
    assert_true(payload["results"][0]["img_id"].startswith(f"{expected_variant}_"), f"{expected_variant} request-level flags must not penetrate runtime")


def check_settings_path_governance() -> None:
    def run_check(manifest_path: Path, config_paths: dict[str, Path]) -> None:
        for scenario in SCENARIOS:
            with patch.dict(os.environ, {"BALLSHOW_REID_CONFIG": str(config_paths[scenario.name])}, clear=False):
                resolved_path = main_module._settings_path()
                settings = main_module.load_settings(resolved_path)
            assert_true(resolved_path == config_paths[scenario.name], "BALLSHOW_REID_CONFIG should select scenario config")
            assert_true(settings.model.variant == scenario.name, f"{scenario.name} config should keep requested variant")
            assert_true(settings.model.fallback_variant == STARTUP_FALLBACK_VARIANT, f"{scenario.name} config should keep fallback base")
            assert_true(settings.model.manifest_file == manifest_path, f"{scenario.name} config should keep manifest path")

    with_runtime_assets(run_check, include_allowed_extensions=True)


def check_query_signature_governance() -> None:
    params = inspect.signature(main_module.query).parameters
    assert_true(tuple(params.keys()) == ("file", "top_k"), "/reid/query should keep only file/top_k inputs")
    assert_true("variant" not in params, "/reid/query must not expose request-level variant")
    assert_true("enable_oaa" not in params, "/reid/query must not expose request-level enable_oaa")
    assert_true("enable_rerank" not in params, "/reid/query must not expose request-level enable_rerank")


def check_variant_startup_and_query_smoke() -> None:
    client = build_client()
    png_bytes = build_png_bytes()

    def run_check(_manifest_path: Path, config_paths: dict[str, Path]) -> None:
        for scenario in SCENARIOS:
            settings = main_module.load_settings(config_paths[scenario.name])
            assert_selection_matches(scenario, resolve_variant_selection(settings.model))
            runtime_state, attempts, active_settings = initialize_runtime_state(settings, gallery_variant=scenario.name)
            assert_true(runtime_state["reid_ready"] is True, f"{scenario.name} runtime should start successfully")
            assert_true(runtime_state["startup_fallback_applied"] is False, f"{scenario.name} should not trigger startup fallback")
            assert_true(attempts == [scenario.name], f"{scenario.name} runtime should initialize once")
            assert_true(runtime_state["variant_selection"].active_variant == scenario.name, f"{scenario.name} runtime should keep active variant")
            assert_true(active_settings.variant == scenario.name, f"{scenario.name} adapter settings should keep active variant")
            assert_true(active_settings.config_file.name == scenario.config_name, f"{scenario.name} adapter should consume manifest config")
            assert_true(active_settings.checkpoint.name == scenario.checkpoint_name, f"{scenario.name} adapter should consume manifest checkpoint")
            with_app_state(runtime_state, lambda scenario=scenario: assert_health_and_query_contract(client, expected_variant=scenario.name, request_override=scenario.request_override, png_bytes=png_bytes))

    with_runtime_assets(run_check, include_allowed_extensions=True)


def check_candidate_fallback_guard() -> None:
    client = build_client()
    png_bytes = build_png_bytes((64, 128, 64))
    base = next(scenario for scenario in SCENARIOS if scenario.name == STARTUP_FALLBACK_VARIANT)

    def run_check(_manifest_path: Path, config_paths: dict[str, Path]) -> None:
        for candidate in SCENARIOS:
            if candidate.name == STARTUP_FALLBACK_VARIANT:
                continue
            runtime_state, attempts, active_settings = initialize_runtime_state(
                main_module.load_settings(config_paths[candidate.name]),
                gallery_variant=STARTUP_FALLBACK_VARIANT,
                fail_variant=candidate.name,
            )
            assert_true(runtime_state["reid_ready"] is True, f"{candidate.name} fallback should keep runtime ready")
            assert_true(runtime_state["startup_fallback_applied"] is True, f"{candidate.name} fallback should be marked as applied")
            assert_true(attempts == [candidate.name, STARTUP_FALLBACK_VARIANT], f"{candidate.name} fallback should retry base exactly once")
            assert_true(runtime_state["variant_selection"].requested_variant == candidate.name, f"{candidate.name} fallback should preserve requested variant")
            assert_true(runtime_state["variant_selection"].active_variant == STARTUP_FALLBACK_VARIANT, f"{candidate.name} fallback should activate base")
            assert_true(active_settings.variant == STARTUP_FALLBACK_VARIANT, f"{candidate.name} fallback should pass base settings into adapter")
            assert_true(active_settings.config_file.name == base.config_name, f"{candidate.name} fallback should switch to base config")
            assert_true(active_settings.checkpoint.name == base.checkpoint_name, f"{candidate.name} fallback should switch to base checkpoint")
            with_app_state(
                runtime_state,
                lambda candidate=candidate: assert_health_and_query_contract(
                    client,
                    expected_variant=STARTUP_FALLBACK_VARIANT,
                    request_override=candidate.request_override,
                    png_bytes=png_bytes,
                ),
            )

    with_runtime_assets(run_check, include_allowed_extensions=True)


def check_query_guard_rails() -> None:
    client = build_client()
    png_bytes = build_png_bytes((128, 32, 32))
    ready_state = {
        "settings": type("ReadySettings", (), {"service": type("Service", (), {"allowed_extensions": [".jpg", ".jpeg", ".png"]})()})(),
        "adapter": FakeAdapter(),
        "gallery_index": FakeGalleryIndex("base"),
        "reid_ready": True,
    }

    def run_check() -> None:
        invalid_ext_response = client.post("/reid/query", data={"top_k": "1"}, files={"file": ("query.gif", png_bytes, "image/gif")})
        invalid_topk_response = client.post("/reid/query", data={"top_k": "0"}, files={"file": ("query.png", png_bytes, "image/png")})
        assert_true(invalid_ext_response.status_code == 400, "/reid/query should reject unsupported image suffixes")
        assert_true(invalid_topk_response.status_code == 400, "/reid/query should reject top_k <= 0")

    with_app_state(ready_state, run_check)


def main() -> None:
    checks: list[tuple[str, Callable[[], None]]] = [
        ("settings path governance", check_settings_path_governance),
        ("query signature governance", check_query_signature_governance),
        ("all variant startup/query smoke", check_variant_startup_and_query_smoke),
        ("candidate fallback guard", check_candidate_fallback_guard),
        ("query guard rails", check_query_guard_rails),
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
    print("[done] reid variant contract guard passed")


if __name__ == "__main__":
    main()
