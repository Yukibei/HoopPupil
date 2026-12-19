from __future__ import annotations

import logging
import uuid
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse

from app.adapters.transreid import TransReIDAdapter
from app.explainability.attention_map import AttentionMapGenerator, save_heatmap
from app.explainability.schemas import (
    AttentionMapResponse,
    AttentionMapSideResponse,
    ExplainCompareDiff,
    ExplainCompareMetrics,
    ExplainCompareResponse,
    RegionAttention,
)
from app.image_utils import load_image_from_bytes

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/reid", tags=["explainability"])

_IMG_SUFFIXES = {".jpg", ".jpeg", ".png"}
_MAX_IMG_SIZE = 10 * 1024 * 1024
_OUTPUT_DIR = Path(__file__).resolve().parents[2] / "output" / "attention_maps"
_generator: AttentionMapGenerator | None = None


def init_explain_module(adapter: object) -> bool:
    global _generator
    if not isinstance(adapter, TransReIDAdapter):
        logger.warning("Explainability skipped because adapter is not TransReIDAdapter")
        _generator = None
        return False
    try:
        _OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
        _generator = AttentionMapGenerator(adapter)
        return True
    except Exception:
        logger.exception("Explainability module initialization failed")
        _generator = None
        return False


def cleanup_explain_module() -> None:
    global _generator
    _generator = None


def _get_generator() -> AttentionMapGenerator:
    if _generator is None:
        raise HTTPException(status_code=503, detail="可解释性模块未初始化")
    return _generator


def _validate_and_load_image(file: UploadFile):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in _IMG_SUFFIXES:
        raise HTTPException(status_code=400, detail=f"仅支持图片格式: {sorted(_IMG_SUFFIXES)}")
    return suffix


async def _read_upload_image(file: UploadFile):
    _validate_and_load_image(file)
    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="上传文件为空")
    if len(image_bytes) > _MAX_IMG_SIZE:
        raise HTTPException(status_code=400, detail="上传图片超过 10MB 限制")
    try:
        return load_image_from_bytes(image_bytes)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"图片解码失败: {exc}") from exc


def _generate_attention(
    *,
    image,
    method: str,
    layer: int,
    head: int | None,
    alpha: float,
):
    generator = _get_generator()
    try:
        return generator.generate(
            image=image,
            method=method,
            layer=layer,
            head=head,
            alpha=alpha,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


def _to_attention_side(filename: str, result, *, source_url: str = "") -> AttentionMapSideResponse:
    save_heatmap(result.overlay_bgr, _OUTPUT_DIR / filename)
    return AttentionMapSideResponse(
        image_url=f"/reid/explain/image/{filename}",
        source_url=source_url,
        method=result.method,
        patch_rows=result.patch_rows,
        patch_cols=result.patch_cols,
        top_regions=[
            RegionAttention(name=item.name, attention_score=round(item.attention_score, 4))
            for item in result.top_regions
        ],
    )


def _region_names(side: AttentionMapSideResponse) -> list[str]:
    return [item.name for item in side.top_regions if item.name]


def _build_compare_diff(left: AttentionMapSideResponse, right: AttentionMapSideResponse) -> ExplainCompareDiff:
    left_names = _region_names(left)
    right_names = _region_names(right)
    shared_regions = [name for name in left_names if name in right_names]
    left_only_regions = [name for name in left_names if name not in right_names]
    right_only_regions = [name for name in right_names if name not in left_names]

    overlap_ratio = round(len(shared_regions) / max(len(left_names), len(right_names), 1), 4)
    left_top = left.top_regions[0].attention_score if left.top_regions else 0.0
    right_top = right.top_regions[0].attention_score if right.top_regions else 0.0
    attention_gap = round(abs(left_top - right_top), 4)
    evidence_score = round(max(0.0, min(1.0, overlap_ratio * 0.62 + (1.0 - attention_gap) * 0.38)), 4)
    supports_match = bool(shared_regions) and evidence_score >= 0.55

    left_focus = left_only_regions[0] if left_only_regions else (left_names[0] if left_names else "上半身")
    right_focus = right_only_regions[0] if right_only_regions else (right_names[0] if right_names else "球衣号码")
    focus_shift = f"左图更关注{left_focus}，右图更关注{right_focus}。"
    summary = (
        f"{focus_shift} 当前热区差异仍支持同人匹配判断。"
        if supports_match
        else f"{focus_shift} 当前热区差异提示需要谨慎复核。"
    )

    return ExplainCompareDiff(
        summary=summary,
        focus_shift=focus_shift,
        supports_match=supports_match,
        metrics=ExplainCompareMetrics(
            overlap_ratio=overlap_ratio,
            attention_gap=attention_gap,
            evidence_score=evidence_score,
        ),
        shared_regions=shared_regions,
        left_only_regions=left_only_regions,
        right_only_regions=right_only_regions,
    )


@router.post("/explain", response_model=AttentionMapResponse)
async def explain_reid(
    file: UploadFile = File(...),
    method: str = "rollout",
    layer: int = -1,
    head: int | None = None,
    alpha: float = 0.45,
) -> AttentionMapResponse:
    image = await _read_upload_image(file)
    result = _generate_attention(image=image, method=method, layer=layer, head=head, alpha=alpha)
    side = _to_attention_side(f"{uuid.uuid4().hex}_attention.jpg", result)
    return AttentionMapResponse(
        image_url=side.image_url,
        method=side.method,
        patch_rows=side.patch_rows,
        patch_cols=side.patch_cols,
        top_regions=side.top_regions,
    )


@router.post("/explain/compare", response_model=ExplainCompareResponse)
async def explain_reid_compare(
    left_file: UploadFile = File(...),
    right_file: UploadFile = File(...),
    method: str = "rollout",
    layer: int = -1,
    head: int | None = None,
    alpha: float = 0.45,
) -> ExplainCompareResponse:
    left_image = await _read_upload_image(left_file)
    right_image = await _read_upload_image(right_file)
    request_id = uuid.uuid4().hex

    left_result = _generate_attention(image=left_image, method=method, layer=layer, head=head, alpha=alpha)
    right_result = _generate_attention(image=right_image, method=method, layer=layer, head=head, alpha=alpha)
    left = _to_attention_side(f"{request_id}_left_attention.jpg", left_result)
    right = _to_attention_side(f"{request_id}_right_attention.jpg", right_result)
    diff = _build_compare_diff(left, right)
    return ExplainCompareResponse(left=left, right=right, diff=diff)


@router.get("/explain/image/{filename}")
async def get_explain_image(filename: str) -> FileResponse:
    safe_name = Path(filename).name
    target = _OUTPUT_DIR / safe_name
    if not target.exists():
        raise HTTPException(status_code=404, detail="热力图不存在")
    return FileResponse(target, media_type="image/jpeg", filename=safe_name)
