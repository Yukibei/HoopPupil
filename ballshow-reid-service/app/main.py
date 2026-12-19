from __future__ import annotations

import asyncio
import logging
import os
import time
from contextlib import asynccontextmanager
from pathlib import Path

from app.service_env import load_service_env
from fastapi import FastAPI, File, Form, HTTPException, UploadFile

from app.bootstrap import initialize_runtime
from app.config import load_settings
from app.court.router import router as court_router
from app.factory import build_adapter
from app.image_utils import load_image_from_bytes
from app.index_store import GalleryIndex
from app.clip.router import router as clip_router
from app.routers.dashboard_router import router as dashboard_router
from app.routers.explain_router import cleanup_explain_module, init_explain_module, router as explain_router
from app.routers.nba_router import router as nba_router
from app.news.router import router as news_router
from app.pose.router import cleanup_pose_modules, init_pose_modules, router as pose_router
from app.scout.router import cleanup_scout_modules, init_scout_modules, router as scout_router
from app.shot.router import cleanup_shot_analyzer, init_shot_analyzer, router as shot_router
from app.routers.video_router import router as video_router
from app.verify.shoe_verify_router import init_verify_module, router as verify_router
from app.training.websocket_handler import router as training_router
from app.action.router import router as action_router
from app.action.runtime import init_action_module, cleanup_action_module

logger = logging.getLogger(__name__)

load_service_env()

DEFAULT_CONFIG_PATH = Path(__file__).resolve().parents[1] / "configs" / "service.example.yml"
app_state: dict[str, object] = {}


def _settings_path() -> Path:
    return Path(os.getenv("BALLSHOW_REID_CONFIG", DEFAULT_CONFIG_PATH))


def _search_gallery(
    *,
    gallery_index: object,
    query_feature,
    top_k: int,
    settings: object,
    rerank_policy: object,
):
    search_with_optional_rerank = getattr(gallery_index, "search_with_optional_rerank", None)
    if callable(search_with_optional_rerank):
        repo_root = getattr(getattr(settings, "model", None), "repo_root", None)
        return search_with_optional_rerank(
            query_feature=query_feature,
            request_top_k=top_k,
            rerank_policy=rerank_policy,
            repo_root=repo_root,
        )
    return gallery_index.search(query_feature, top_k)  # type: ignore[union-attr]


def _serialize_search_result(item: object) -> dict[str, object]:
    if isinstance(item, dict):
        return {
            "img_id": item["img_id"],
            "score": round(float(item["score"]), 6),
        }
    return {
        "img_id": getattr(item, "img_id"),
        "score": round(float(getattr(item, "score")), 6),
    }


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = load_settings(_settings_path())
    runtime_state = initialize_runtime(
        settings=settings,
        build_adapter=build_adapter,
        load_gallery=lambda: GalleryIndex.load(
            settings.gallery.index_file,
            settings.gallery.meta_file,
        ),
    )

    app_state.clear()
    app_state.update(runtime_state)

    app.state.settings = runtime_state["settings"]
    app.state.adapter = runtime_state["adapter"]
    app.state.gallery_index = runtime_state["gallery_index"]
    app.state.reid_ready = runtime_state["reid_ready"]
    app.state.variant_selection = runtime_state["variant_selection"]
    app.state.rerank_policy = runtime_state["rerank_policy"]

    if runtime_state["reid_ready"]:
        variant_selection = runtime_state["variant_selection"]
        if runtime_state["startup_fallback_applied"]:
            logger.warning(
                "ReID runtime initialized with startup fallback: requested=%s active=%s source=%s",
                variant_selection.requested_variant,
                variant_selection.active_variant,
                variant_selection.source,
            )
        else:
            logger.info(
                "ReID runtime initialized successfully: variant=%s source=%s",
                variant_selection.active_variant,
                variant_selection.source,
            )
    else:
        logger.warning("ReID runtime unavailable, /reid/query will return 503 until recovered")

    pose_ok = init_pose_modules()
    if pose_ok:
        logger.info("Pose modules initialized")
    else:
        logger.warning("Pose modules unavailable")

    action_ok = init_action_module()
    if action_ok:
        logger.info("PP-TSM action recognition module initialized")
    else:
        logger.warning("PP-TSM action recognition module unavailable (model not found or init failed)")

    shot_ok = False
    adapter = runtime_state["adapter"]
    if adapter is not None:
        shot_ok = init_shot_analyzer(adapter)
        if shot_ok:
            logger.info("Shot analyzer initialized")
        else:
            logger.warning("Shot analyzer unavailable")
    else:
        logger.warning("Shot analyzer skipped because ReID adapter is unavailable")

    scout_ok = init_scout_modules()
    if scout_ok:
        logger.info("Scout modules initialized")
    else:
        logger.warning("Scout modules unavailable")

    verify_ok = init_verify_module()
    if verify_ok:
        logger.info("Shoe verify module initialized")
    else:
        logger.warning("Shoe verify module initialized in degraded mode")

    explain_ok = False
    if adapter is not None:
        explain_ok = init_explain_module(adapter)
        if explain_ok:
            logger.info("Explainability module initialized")
        else:
            logger.warning("Explainability module unavailable")
    else:
        logger.warning("Explainability module skipped because ReID adapter is unavailable")

    # 预热资讯缓存，避免首次打开页面超时
    try:
        from app.news.aggregator import preheat_news_cache
        await asyncio.wait_for(preheat_news_cache(), timeout=30.0)
    except asyncio.TimeoutError:
        logger.warning("News feed preheat timed out, will retry on first request")
    except Exception:
        logger.warning("News feed preheat failed, will retry on first request")

    yield

    cleanup_pose_modules()
    if action_ok:
        cleanup_action_module()
    if shot_ok:
        cleanup_shot_analyzer()
    cleanup_scout_modules()
    if explain_ok:
        cleanup_explain_module()
    app_state.clear()


app = FastAPI(title="BallShow ReID Service", lifespan=lifespan)
app.include_router(pose_router)
app.include_router(dashboard_router)
app.include_router(clip_router)
app.include_router(court_router)
app.include_router(explain_router)
app.include_router(nba_router)
app.include_router(video_router)
app.include_router(shot_router)
app.include_router(scout_router)
app.include_router(news_router)
app.include_router(verify_router)
app.include_router(training_router)
app.include_router(action_router)


@app.get("/health")
def health() -> dict[str, object]:
    adapter = app_state.get("adapter")
    model_name = adapter.model_name if adapter is not None else "unknown"
    return {
        "status": "ok",
        "model": model_name,
        "reidReady": bool(app_state.get("reid_ready")),
    }


@app.post("/reid/query")
async def query(
    file: UploadFile = File(...),
    top_k: int = Form(default=10),
) -> dict[str, object]:
    settings = app_state.get("settings")
    adapter = app_state.get("adapter")
    gallery_index = app_state.get("gallery_index")
    rerank_policy = app_state.get("rerank_policy")

    if settings is None or adapter is None or gallery_index is None:
        raise HTTPException(status_code=503, detail="ReID service is not ready")

    suffix = Path(file.filename or "").suffix.lower()
    allowed_extensions = set(settings.service.allowed_extensions)  # type: ignore[attr-defined]
    if suffix not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Unsupported image format")
    if top_k <= 0:
        raise HTTPException(status_code=400, detail="top_k must be greater than 0")

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty file")

    image = load_image_from_bytes(image_bytes)
    start_time = time.perf_counter()
    features = adapter.extract_features([image])  # type: ignore[union-attr]
    results = _search_gallery(
        gallery_index=gallery_index,
        query_feature=features[0],
        top_k=top_k,
        settings=settings,
        rerank_policy=rerank_policy,
    )
    cost_ms = int((time.perf_counter() - start_time) * 1000)

    return {
        "results": [_serialize_search_result(item) for item in results],
        "cost_ms": cost_ms,
    }
