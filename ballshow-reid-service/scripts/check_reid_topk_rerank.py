from __future__ import annotations

import inspect
import sys
from pathlib import Path
from typing import Callable

from fastapi import FastAPI
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import app.bootstrap as bootstrap_module
import app.main as main_module
import app.routers.explain_router as explain_router_module
from scripts.reid_guard.common import assert_true, build_png_bytes, with_runtime_assets


class FakeAdapter:
    model_name = "transreid"

    def extract_features(self, _images):
        return [[0.25, 0.75]]


class ObservedGalleryIndex:
    def __init__(self, policy, *, variant: str, fail_rerank: bool = False, gallery_size: int = 200) -> None:
        self.policy = policy
        self.variant = variant
        self.fail_rerank = fail_rerank
        self.gallery_size = gallery_size
        self.request_top_k_calls: list[int] = []
        self.base_fetch_top_k_calls: list[int] = []
        self.rerank_candidate_top_k_calls: list[int] = []
        self.fallback_count = 0
        self.full_gallery_rerank_detected = False

    def search(self, _feature, top_k: int):
        self.request_top_k_calls.append(top_k)
        if not self.policy.enabled or top_k > self.policy.max_candidate_top_k:
            fetch_top_k = top_k
            candidates = self._build_candidates(fetch_top_k)
            self.base_fetch_top_k_calls.append(fetch_top_k)
            return candidates[:top_k]
        fetch_top_k = self.policy.resolve_search_top_k(top_k)
        candidates = self._build_candidates(fetch_top_k)
        self.base_fetch_top_k_calls.append(fetch_top_k)
        self.rerank_candidate_top_k_calls.append(len(candidates))
        self.full_gallery_rerank_detected = self.full_gallery_rerank_detected or len(candidates) >= self.gallery_size
        try:
            reranked = self._rerank(candidates)
        except RuntimeError:
            self.fallback_count += 1
            return candidates[:top_k]
        return reranked[:top_k]

    def _build_candidates(self, count: int) -> list[dict[str, float | str]]:
        return [{"img_id": f"{self.variant}_{index + 1:03d}.jpg", "score": 1.0 - index * 0.001} for index in range(count)]

    def _rerank(self, candidates: list[dict[str, float | str]]) -> list[dict[str, float | str]]:
        if self.fail_rerank:
            raise RuntimeError("rerank boom")
        return list(reversed(candidates))


def build_client() -> TestClient:
    app = FastAPI()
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


def write_rerank_config(base_config_path: Path, *, enabled: bool) -> Path:
    mode = "on" if enabled else "off"
    target = base_config_path.with_name(f"{base_config_path.stem}.rerank.{mode}.yml")
    target.write_text(
        base_config_path.read_text(encoding="utf-8")
        + "\n".join(
            [
                "rerank:",
                f"  enabled: {'true' if enabled else 'false'}",
                "  candidate_top_k: 20",
                "  max_candidate_top_k: 50",
                "  k1: 6",
                "  k2: 2",
                "  lambda_value: 0.5",
                "",
            ]
        ),
        encoding="utf-8",
    )
    return target


def with_oaa_rerank_configs(callback: Callable[[Path, Path], None]) -> None:
    def run(_manifest_path: Path, config_paths: dict[str, Path]) -> None:
        base_config = config_paths["oaa"]
        callback(
            write_rerank_config(base_config, enabled=False),
            write_rerank_config(base_config, enabled=True),
        )

    with_runtime_assets(run, include_allowed_extensions=True)


def build_runtime_state(config_path: Path, *, fail_rerank: bool = False):
    settings = main_module.load_settings(config_path)
    state = bootstrap_module.initialize_runtime(
        settings=settings,
        build_adapter=lambda _model_settings: FakeAdapter(),
        load_gallery=lambda: object(),
    )
    assert_true(state["reid_ready"] is True, "oaa runtime should start successfully")
    assert_true(state["startup_fallback_applied"] is False, "oaa runtime should not fallback")
    assert_true(state["variant_selection"].active_variant == "oaa", "top-k rerank guard should stay on oaa variant")
    gallery = ObservedGalleryIndex(state["rerank_policy"], variant="oaa", fail_rerank=fail_rerank)
    state["gallery_index"] = gallery
    return state, gallery


def run_query_case(client: TestClient, config_path: Path, *, request_top_k: int, fail_rerank: bool = False):
    runtime_state, gallery = build_runtime_state(config_path, fail_rerank=fail_rerank)
    captured: dict[str, object] = {}

    def invoke() -> None:
        response = client.post(
            "/reid/query",
            data={"top_k": str(request_top_k)},
            files={"file": ("query.png", build_png_bytes(), "image/png")},
        )
        payload = response.json()
        assert_true(response.status_code == 200, f"top_k={request_top_k} query should pass")
        assert_true(set(payload.keys()) == {"results", "cost_ms"}, f"top_k={request_top_k} response keys changed")
        assert_true(len(payload["results"]) == request_top_k, f"top_k={request_top_k} should keep result count")
        assert_true(all(item["img_id"].startswith("oaa_") for item in payload["results"]), f"top_k={request_top_k} should stay on oaa gallery ids")
        captured["payload"] = payload

    with_app_state(runtime_state, invoke)
    return runtime_state, gallery, captured["payload"]


def check_explainability_signature_guard() -> None:
    explain_params = inspect.signature(explain_router_module.explain_reid).parameters
    compare_params = inspect.signature(explain_router_module.explain_reid_compare).parameters
    assert_true("enable_rerank" not in explain_params, "/reid/explain must not expose rerank param")
    assert_true("enable_rerank" not in compare_params, "/reid/explain/compare must not expose rerank param")


def check_rerank_disabled_case() -> None:
    client = build_client()

    def run(off_config: Path, _on_config: Path) -> None:
        state, gallery, _payload = run_query_case(client, off_config, request_top_k=12)
        assert_true(state["rerank_policy"].enabled is False, "disabled case should keep rerank off")
        assert_true(gallery.request_top_k_calls == [12], "disabled case should forward request top_k")
        assert_true(gallery.base_fetch_top_k_calls == [12], "disabled case should use base search only")
        assert_true(gallery.rerank_candidate_top_k_calls == [], "disabled case must not call rerank")
        assert_true(gallery.fallback_count == 0, "disabled case must not trigger fallback")

    with_oaa_rerank_configs(run)


def check_rerank_enabled_small_topk_case() -> None:
    client = build_client()

    def run(_off_config: Path, on_config: Path) -> None:
        state, gallery, _payload = run_query_case(client, on_config, request_top_k=10)
        assert_true(state["rerank_policy"].enabled is True, "enabled case should turn rerank on")
        assert_true(gallery.base_fetch_top_k_calls == [20], "small top_k should expand to candidate_top_k before rerank")
        assert_true(gallery.rerank_candidate_top_k_calls == [20], "small top_k should rerank bounded candidate set")
        assert_true(gallery.full_gallery_rerank_detected is False, "small top_k must not trigger full-gallery rerank")
        assert_true(gallery.fallback_count == 0, "small top_k should not trigger fallback")

    with_oaa_rerank_configs(run)


def check_rerank_enabled_boundary_topk_case() -> None:
    client = build_client()

    def run(_off_config: Path, on_config: Path) -> None:
        _state, gallery, _payload = run_query_case(client, on_config, request_top_k=50)
        assert_true(gallery.base_fetch_top_k_calls == [50], "top_k=50 should rerank only bounded 50 candidates")
        assert_true(gallery.rerank_candidate_top_k_calls == [50], "top_k=50 should still use rerank")
        assert_true(gallery.full_gallery_rerank_detected is False, "top_k=50 must not trigger full-gallery rerank")

    with_oaa_rerank_configs(run)


def check_rerank_enabled_large_topk_case() -> None:
    client = build_client()

    def run(_off_config: Path, on_config: Path) -> None:
        _state, gallery, _payload = run_query_case(client, on_config, request_top_k=80)
        assert_true(gallery.base_fetch_top_k_calls == [80], "top_k>50 should keep base retrieval depth equal to request top_k")
        assert_true(gallery.rerank_candidate_top_k_calls == [], "top_k>50 should skip rerank entirely")
        assert_true(gallery.full_gallery_rerank_detected is False, "top_k>50 must not trigger full-gallery rerank")

    with_oaa_rerank_configs(run)


def check_rerank_failure_fallback_case() -> None:
    client = build_client()

    def run(_off_config: Path, on_config: Path) -> None:
        _state, gallery, payload = run_query_case(client, on_config, request_top_k=20, fail_rerank=True)
        assert_true(gallery.base_fetch_top_k_calls == [20], "fallback case should still fetch bounded candidates first")
        assert_true(gallery.rerank_candidate_top_k_calls == [20], "fallback case should attempt rerank once")
        assert_true(gallery.fallback_count == 1, "fallback case should degrade to base retrieval automatically")
        assert_true(payload["results"][0]["img_id"] == "oaa_001.jpg", "fallback case should return base-ranked results after rerank failure")

    with_oaa_rerank_configs(run)


def main() -> None:
    checks: list[tuple[str, Callable[[], None]]] = [
        ("explainability signature guard", check_explainability_signature_guard),
        ("rerank disabled", check_rerank_disabled_case),
        ("rerank enabled small top_k", check_rerank_enabled_small_topk_case),
        ("rerank enabled boundary top_k", check_rerank_enabled_boundary_topk_case),
        ("rerank enabled large top_k", check_rerank_enabled_large_topk_case),
        ("rerank failure fallback", check_rerank_failure_fallback_case),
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
    print("[done] reid top-k rerank guard passed")


if __name__ == "__main__":
    main()
