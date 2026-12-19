import io
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np
from fastapi import FastAPI
from fastapi.testclient import TestClient
from PIL import Image

import app.main as main_module
from app.config import RerankSettings
from app.index_store import GalleryIndex
from app.reid.runtime.rerank_policy import build_rerank_policy
from app.routers.video_router import router as video_router


def build_png_bytes(color: tuple[int, int, int] = (24, 96, 180)) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (8, 8), color).save(buffer, format="PNG")
    return buffer.getvalue()


class FakeAdapter:
    model_name = "transreid"

    def extract_features(self, _images):
        return np.asarray([[1.0, 0.0]], dtype=np.float32)


class ReIDSearchRerankTest(unittest.TestCase):
    def test_gallery_index_should_keep_baseline_order_when_rerank_disabled(self) -> None:
        gallery = self._build_gallery_index(4)

        results = gallery.search_with_optional_rerank(
            query_feature=np.asarray([1.0, 0.0], dtype=np.float32),
            request_top_k=3,
            rerank_policy=build_rerank_policy(RerankSettings(enabled=False)),
            repo_root=Path("D:/repo"),
        )

        self.assertEqual(["img-0", "img-1", "img-2"], [item.img_id for item in results])

    def test_gallery_index_should_expand_search_top_k_and_truncate_after_rerank(self) -> None:
        gallery = self._build_gallery_index(5)

        with patch(
            "app.reid.search.postprocess.topk_rerank.run_topk_rerank",
            side_effect=lambda *, query_feature, candidates, repo_root, k1, k2, lambda_value: [candidates[2], candidates[0], candidates[1]],
        ) as rerank_mock:
            results = gallery.search_with_optional_rerank(
                query_feature=np.asarray([1.0, 0.0], dtype=np.float32),
                request_top_k=2,
                rerank_policy=build_rerank_policy(
                    RerankSettings(enabled=True, candidate_top_k=3, max_candidate_top_k=5, k1=6, k2=2, lambda_value=0.5)
                ),
                repo_root=Path("D:/repo"),
            )

        self.assertEqual(1, rerank_mock.call_count)
        self.assertEqual(3, len(rerank_mock.call_args.kwargs["candidates"]))
        self.assertEqual(["img-2", "img-0"], [item.img_id for item in results])

    def test_gallery_index_should_only_rerank_first_50_candidates_when_request_top_k_exceeds_50(self) -> None:
        gallery = self._build_gallery_index(80)

        with patch(
            "app.reid.search.postprocess.topk_rerank.run_topk_rerank",
            side_effect=lambda *, query_feature, candidates, repo_root, k1, k2, lambda_value: list(reversed(candidates)),
        ) as rerank_mock:
            results = gallery.search_with_optional_rerank(
                query_feature=np.asarray([1.0, 0.0], dtype=np.float32),
                request_top_k=60,
                rerank_policy=build_rerank_policy(
                    RerankSettings(enabled=True, candidate_top_k=20, max_candidate_top_k=80, k1=6, k2=2, lambda_value=0.5)
                ),
                repo_root=Path("D:/repo"),
            )

        self.assertEqual(1, rerank_mock.call_count)
        self.assertEqual(50, len(rerank_mock.call_args.kwargs["candidates"]))
        self.assertEqual(60, len(results))
        self.assertEqual("img-49", results[0].img_id)
        self.assertEqual("img-0", results[49].img_id)
        self.assertEqual("img-50", results[50].img_id)
        self.assertEqual("img-59", results[59].img_id)

    def test_query_should_fallback_to_baseline_when_rerank_raises(self) -> None:
        client = self._build_query_client()
        original_state = dict(main_module.app_state)
        ready_state = self._build_runtime_state(build_rerank_policy(RerankSettings(enabled=True, candidate_top_k=3, max_candidate_top_k=5)))
        main_module.app_state.clear()
        main_module.app_state.update(ready_state)
        try:
            with self.assertLogs("app.index_store", level="ERROR") as logs:
                with patch(
                    "app.reid.search.postprocess.topk_rerank.run_topk_rerank",
                    side_effect=RuntimeError("rerank boom"),
                ):
                    response = client.post(
                        "/reid/query",
                        data={"top_k": "3"},
                        files={"file": ("query.png", build_png_bytes(), "image/png")},
                    )
        finally:
            main_module.app_state.clear()
            main_module.app_state.update(original_state)

        payload = response.json()
        self.assertEqual(200, response.status_code)
        self.assertEqual(["img-0", "img-1", "img-2"], [item["img_id"] for item in payload["results"]])
        self.assertTrue(any("fallback to baseline" in message for message in logs.output))

    def test_video_query_should_apply_rerank_without_changing_contract(self) -> None:
        app = FastAPI()
        app.include_router(video_router)
        app.state.settings = SimpleNamespace(
            service=SimpleNamespace(allowed_extensions=[".mp4"]),
            model=SimpleNamespace(repo_root=Path("D:/repo")),
        )
        app.state.adapter = FakeAdapter()
        app.state.gallery_index = self._build_gallery_index(4)
        app.state.rerank_policy = build_rerank_policy(
            RerankSettings(enabled=True, candidate_top_k=3, max_candidate_top_k=5, k1=6, k2=2, lambda_value=0.5)
        )
        client = TestClient(app)

        with patch(
            "app.routers.video_router._extract_frames",
            return_value=[(1, 0.0, Image.new("RGB", (8, 8), (10, 20, 30)))],
        ):
            with patch(
                "app.reid.search.postprocess.topk_rerank.run_topk_rerank",
                side_effect=lambda *, query_feature, candidates, repo_root, k1, k2, lambda_value: [candidates[2], candidates[0], candidates[1]],
            ):
                response = client.post(
                    "/reid/video/query",
                    data={"frame_interval": "1", "top_k": "2"},
                    files={"file": ("clip.mp4", b"fake-video", "video/mp4")},
                )

        payload = response.json()
        self.assertEqual(200, response.status_code)
        self.assertEqual(["frames", "total_frames", "cost_ms"], list(payload.keys()))
        self.assertEqual(["img-2", "img-0"], [item["img_id"] for item in payload["frames"][0]["results"]])

    def _build_query_client(self) -> TestClient:
        app = FastAPI()
        app.add_api_route("/reid/query", main_module.query, methods=["POST"])
        return TestClient(app)

    def _build_runtime_state(self, rerank_policy) -> dict[str, object]:
        return {
            "settings": SimpleNamespace(
                service=SimpleNamespace(allowed_extensions=[".png"]),
                model=SimpleNamespace(repo_root=Path("D:/repo")),
            ),
            "adapter": FakeAdapter(),
            "gallery_index": self._build_gallery_index(5),
            "reid_ready": True,
            "rerank_policy": rerank_policy,
        }

    def _build_gallery_index(self, size: int) -> GalleryIndex:
        features = np.asarray([[1.0, 0.0]] + [[1.0 - index * 0.01, 0.1 + index * 0.01] for index in range(1, size)], dtype=np.float32)
        ids = [f"img-{index}" for index in range(size)]
        paths = [f"/gallery/img-{index}.jpg" for index in range(size)]
        return GalleryIndex(features=features, ids=ids, paths=paths)


if __name__ == "__main__":
    unittest.main()
