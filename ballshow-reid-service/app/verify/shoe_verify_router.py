"""Shoe verification router backed by a multimodal LLM."""

from __future__ import annotations

import base64
import json
import logging
import os
import re
from pathlib import Path
from typing import Any, Iterable, Sequence

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.llm.factory import LLMFactory

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/verify", tags=["shoe-verify"])

_llm = None

_PROVIDER_DEFAULTS: dict[str, dict[str, str]] = {
    "dashscope": {
        "base_url": "https://dashscope.aliyuncs.com/compatible-mode/v1",
        "model": "qwen-vl-max-latest",
    },
    "deepseek": {
        "base_url": "https://api.deepseek.com/v1",
        "model": "deepseek-chat",
    },
    "openai_compat": {
        "base_url": "",
        "model": "qwen-vl-max-latest",
    },
    "mock": {
        "base_url": "",
        "model": "mock-llm",
    },
}

VERIFY_RESPONSE_GUIDE = """
Return JSON only.
You must first identify the most likely basketball shoe before judging authenticity.

Required JSON fields:
{
  "verdict": "real" | "suspect" | "fake",
  "confidence": 0-100,
  "brand": "brand name or unknown",
  "series": "series or unknown",
  "model": "model or unknown",
  "styleName": "full style name or unknown",
  "colorway": "colorway or unknown",
  "styleCode": "SKU/style code or unknown",
  "styleConfidence": 0-100,
  "matchedCatalog": "exact label from candidate catalog or unknown",
  "styleSummary": "short summary explaining why this shoe was identified as that style",
  "authenticitySummary": "short summary explaining why the uploaded shoe looks authentic / suspicious / fake compared with that style",
  "referencePoints": ["2-4 expected authentic traits of that style"],
  "observedHighlights": ["2-4 traits actually visible in the uploaded images"],
  "riskPoints": ["0-4 missing details or suspicious points"],
  "features": [
    {"name": "鞋底纹路", "score": 0-100},
    {"name": "缝线工艺", "score": 0-100},
    {"name": "材质质感", "score": 0-100},
    {"name": "Logo标识", "score": 0-100},
    {"name": "色差分析", "score": 0-100},
    {"name": "鞋型轮廓", "score": 0-100}
  ],
  "remark": "final professional conclusion"
}

Rules:
- If the exact style cannot be confirmed, still provide the closest likely style and lower styleConfidence.
- referencePoints should describe authentic traits of the identified style.
- observedHighlights should describe what is actually visible in the uploaded images.
- riskPoints should mention hidden angles, mismatches, or unresolved concerns.
- Do not output markdown.
"""

CATALOG_IDENTIFY_PROMPT_TEMPLATE = """
你在一个封闭的球鞋参考库中做款式初筛。
你只能从给定候选列表中选择最可能的鞋款，不允许输出列表外的名称。

返回 JSON：
{
  "candidates": [
    {"label": "候选列表中的原始标签", "reason": "简短原因"}
  ]
}

要求：
- 最多返回 3 个候选，按可能性排序。
- label 必须和候选列表中的原始标签完全一致。
- 如果把握不高，也要从候选列表里选最接近的项。
"""

VERIFY_PROMPT_TEMPLATE = """你是一名专业的球鞋鉴定师，请根据上传的球鞋图片做多图交叉判断。

请重点分析以下 6 个维度：
1. 鞋底纹路
2. 缝线工艺
3. 材质质感
4. Logo 标识
5. 色差分析
6. 鞋型轮廓

必须只返回 JSON，格式如下：
{
  "verdict": "real" | "suspect" | "fake",
  "confidence": 0-100 的整数,
  "features": [
    {"name": "鞋底纹路", "score": 0-100 的整数},
    {"name": "缝线工艺", "score": 0-100 的整数},
    {"name": "材质质感", "score": 0-100 的整数},
    {"name": "Logo标识", "score": 0-100 的整数},
    {"name": "色差分析", "score": 0-100 的整数},
    {"name": "鞋型轮廓", "score": 0-100 的整数}
  ],
  "remark": "一句话说明结论"
}

打分要求：
- score >= 80 表示该维度较可信
- 50 <= score < 80 表示该维度存疑
- score < 50 表示该维度明显异常
- 综合结论由所有维度共同决定，不能只看单一角度
- 如果图片角度不足或关键信息缺失，也要在 remark 里明确写出
"""


def init_verify_module() -> bool:
    global _llm

    config = _resolve_verify_llm_config()
    provider = config["provider"]
    api_key = config["api_key"]
    model = config["model"]
    base_url = config["base_url"]

    if provider == "mock":
        logger.warning("Shoe verify provider is mock; disabling route instead of serving fake results")
        _llm = None
        return False

    if not api_key:
        logger.warning("Shoe verify provider=%s has no API key configured", provider)
        _llm = None
        return False

    if provider == "openai_compat" and not base_url:
        logger.warning("Shoe verify openai_compat provider requires SHOE_VERIFY_LLM_BASE_URL")
        _llm = None
        return False

    try:
        _llm = LLMFactory.create(provider=provider, api_key=api_key, model=model, base_url=base_url)
        logger.info(
            "Shoe verify LLM initialized: provider=%s, model=%s, base_url=%s",
            provider,
            _llm.get_model_name(),
            _sanitize_base_url(base_url),
        )
        return True
    except Exception as exc:
        logger.exception("Failed to initialize shoe verify LLM: %s", exc)
        _llm = None
        return False


@router.post("/shoe")
async def verify_shoe(
    file: UploadFile | None = File(default=None),
    files: list[UploadFile] | None = File(default=None),
) -> dict[str, Any]:
    if _llm is None:
        init_verify_module()

    if _llm is None:
        raise HTTPException(status_code=503, detail="AI 鉴定模型未配置或初始化失败")

    uploads = _normalize_uploads(file, files)
    if not uploads:
        raise HTTPException(status_code=400, detail="请至少上传一张球鞋图片")

    image_urls: list[str] = []
    upload_descriptions: list[str] = []
    for upload in uploads:
        image_bytes = await upload.read()
        if not image_bytes:
            raise HTTPException(status_code=400, detail=f"图片 {upload.filename or 'unknown'} 为空")
        if len(image_bytes) > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="单张图片大小不能超过 10MB")

        mime_type = _resolve_mime_type(upload)
        image_urls.append(_to_data_url(image_bytes, mime_type))
        upload_descriptions.append(f"{upload.filename or 'unknown'} ({mime_type}, {len(image_bytes)} bytes)")

    reference_candidates = await _identify_reference_candidates(image_urls)
    reference_image_urls = _load_reference_image_urls(reference_candidates)
    prompt = _build_prompt(upload_descriptions, reference_candidates)

    try:
        raw = await _llm.chat(prompt, images=[*image_urls, *reference_image_urls])
        result = _parse_llm_response(raw)
        result["imageCount"] = len(image_urls)
        result["model"] = _llm.get_model_name()
        result["mock"] = _llm.get_model_name().startswith("mock")
        result["candidateStyles"] = [
            {
                "label": item["label"],
                "brand": item["brand"],
                "styleName": item["styleName"],
            }
            for item in reference_candidates
        ]
        result["referenceCatalogUsed"] = bool(reference_candidates)
        return result
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Shoe verify request failed: %s", exc, exc_info=True)
        raise HTTPException(status_code=502, detail="AI 鉴定服务暂时不可用，请稍后重试") from exc


def _read_env(*keys: str, default: str) -> str:
    for key in keys:
        value = os.getenv(key)
        if value:
            return value
    return default


def _resolve_verify_llm_config() -> dict[str, str]:
    explicit_provider = os.getenv("SHOE_VERIFY_LLM_PROVIDER", "").strip().lower()
    provider = explicit_provider or _read_env("POSE_LLM_PROVIDER", default="dashscope").strip().lower() or "dashscope"

    explicit_base_url = os.getenv("SHOE_VERIFY_LLM_BASE_URL", "").strip()
    explicit_model = os.getenv("SHOE_VERIFY_LLM_MODEL", "").strip()
    api_key = _read_env("SHOE_VERIFY_LLM_API_KEY", "LLM_API_KEY", "POSE_LLM_API_KEY", default="").strip()

    defaults = _PROVIDER_DEFAULTS.get(provider, _PROVIDER_DEFAULTS["dashscope"])
    base_url = explicit_base_url or defaults["base_url"]
    model = explicit_model or defaults["model"]

    if not explicit_base_url:
        generic_base_url = _read_env("LLM_BASE_URL", "POSE_LLM_BASE_URL", default="").strip()
        if generic_base_url and generic_base_url != base_url:
            logger.info(
                "Ignoring generic LLM base URL for shoe verify: provider=%s, generic=%s, effective=%s",
                provider,
                _sanitize_base_url(generic_base_url),
                _sanitize_base_url(base_url),
            )

    return {
        "provider": provider,
        "api_key": api_key,
        "model": model,
        "base_url": base_url,
    }


def _sanitize_base_url(base_url: str) -> str:
    if not base_url:
        return "<empty>"
    if "://" not in base_url:
        return base_url
    scheme, remainder = base_url.split("://", 1)
    host = remainder.split("/", 1)[0]
    return f"{scheme}://{host}"


def _normalize_uploads(
    file: UploadFile | None,
    files: Sequence[UploadFile] | None,
) -> list[UploadFile]:
    if files:
        return [item for item in files if item is not None]
    return [file] if file is not None else []


def _resolve_mime_type(upload: UploadFile) -> str:
    content_type = upload.content_type or ""
    if content_type.startswith("image/"):
        return content_type

    filename = (upload.filename or "").lower()
    if filename.endswith(".png"):
        return "image/png"
    if filename.endswith(".webp"):
        return "image/webp"
    return "image/jpeg"


def _to_data_url(content: bytes, mime_type: str) -> str:
    encoded = base64.b64encode(content).decode("utf-8")
    return f"data:{mime_type};base64,{encoded}"


async def _identify_reference_candidates(image_urls: Sequence[str]) -> list[dict[str, Any]]:
    if _llm is None or not image_urls:
        return []

    catalog = _load_reference_catalog()
    if not catalog:
        return []

    known_labels = {item["label"] for item in catalog}
    reference_images = _load_reference_image_urls(catalog)
    prompt = _build_catalog_identification_prompt(catalog, upload_count=len(image_urls))

    try:
        raw = await _llm.chat(prompt, images=[*image_urls, *reference_images])
        labels = _parse_candidate_response(raw, known_labels)
        if not labels:
            return []
        selected = [item for item in catalog if item["label"] in labels]
        selected.sort(key=lambda item: labels.index(item["label"]))
        return selected[:3]
    except Exception as exc:
        logger.warning("Failed to identify shoe candidates from reference catalog: %s", exc)
        return []


def _load_reference_catalog(reference_dir: str | None = None) -> list[dict[str, Any]]:
    root = Path(reference_dir or _default_reference_dir())
    if not root.exists() or not root.is_dir():
        return []

    catalog: list[dict[str, Any]] = []
    for child in sorted(root.iterdir(), key=_catalog_sort_key):
        if not child.is_dir():
            continue
        image_paths = [str(path) for path in sorted(child.iterdir()) if path.is_file() and _is_image_file(path)]
        if not image_paths:
            continue

        style_name = _strip_catalog_prefix(child.name)
        brand = _infer_brand(style_name)
        catalog.append(
            {
                "label": child.name,
                "styleName": _compose_catalog_style_name(style_name, brand),
                "brand": brand,
                "imagePaths": image_paths[:2],
            }
        )
    return catalog


def _default_reference_dir() -> str:
    configured = os.getenv("SHOE_VERIFY_REFERENCE_DIR", "").strip()
    if configured:
        return configured
    return str(Path(__file__).resolve().parents[3] / "球鞋交易市场" / "球鞋图片")


def _is_image_file(path: Path) -> bool:
    return path.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}


def _strip_catalog_prefix(label: str) -> str:
    return re.sub(r"^鞋款\s*\d+\s*", "", label).strip()


def _infer_brand(style_name: str) -> str:
    normalized = style_name.lower()
    if normalized.startswith("nike"):
        return "Nike"
    if normalized.startswith("air jordan") or normalized.startswith("jordan"):
        return "Jordan"
    if "科比" in style_name or "kobe" in normalized:
        return "Nike"
    if "詹姆斯" in style_name or "lebron" in normalized:
        return "Nike"
    if "gt " in normalized or normalized.startswith("gt "):
        return "Nike"
    if "喷泡" in style_name or "foamposite" in normalized:
        return "Nike"
    if "安德玛" in style_name or "under armour" in normalized:
        return "Under Armour"
    if "库里" in style_name or "curry" in normalized:
        return "Under Armour"
    if "李宁" in style_name or "lining" in normalized or "li-ning" in normalized:
        return "Li-Ning"
    if "韦德之道" in style_name or "wade" in normalized:
        return "Li-Ning"
    if "adidas" in normalized:
        return "Adidas"
    return ""


def _compose_catalog_style_name(style_name: str, brand: str) -> str:
    if not brand:
        return style_name
    normalized = style_name.lower()
    if normalized.startswith(brand.lower()):
        return style_name
    return f"{brand} {style_name}"


def _catalog_sort_key(item: Path) -> tuple[int, str]:
    match = re.match(r"鞋款\s*(\d+)", item.name)
    if match:
        return int(match.group(1)), item.name
    return 10**9, item.name


def _build_catalog_identification_prompt(catalog: Sequence[dict[str, Any]], upload_count: int) -> str:
    lines = []
    for index, item in enumerate(catalog, start=upload_count + 1):
        brand = item["brand"] or "unknown"
        lines.append(
            f"- 参考图 {index} 对应：{item['label']} | brand={brand} | style={item['styleName']}"
        )
    joined = "\n".join(lines)
    return (
        f"{CATALOG_IDENTIFY_PROMPT_TEMPLATE}\n\n"
        f"前 {upload_count} 张图片是用户上传图，从第 {upload_count + 1} 张开始依次是参考鞋库代表图。\n"
        f"参考图与鞋款映射：\n{joined}"
    )


def _parse_candidate_response(raw: str, known_labels: set[str]) -> list[str]:
    start = raw.find("{")
    end = raw.rfind("}") + 1
    if start < 0 or end <= start:
        raise ValueError("Candidate response does not contain JSON")

    data = json.loads(raw[start:end])
    candidates = data.get("candidates")
    if not isinstance(candidates, list):
        return []

    labels: list[str] = []
    for item in candidates:
        label = _normalize_text(item.get("label") if isinstance(item, dict) else item)
        if label and label in known_labels and label not in labels:
            labels.append(label)
        if len(labels) >= 3:
            break
    return labels


def _load_reference_image_urls(reference_candidates: Sequence[dict[str, Any]]) -> list[str]:
    urls: list[str] = []
    for item in reference_candidates:
        for image_path in item.get("imagePaths", [])[:1]:
            path = Path(image_path)
            if not path.exists():
                continue
            content = path.read_bytes()
            urls.append(_to_data_url(content, _mime_type_from_path(path)))
    return urls


def _mime_type_from_path(path: Path) -> str:
    suffix = path.suffix.lower()
    if suffix == ".png":
        return "image/png"
    if suffix == ".webp":
        return "image/webp"
    return "image/jpeg"


def _build_prompt(upload_descriptions: Iterable[str], reference_candidates: Sequence[dict[str, Any]]) -> str:
    descriptions = list(upload_descriptions)
    joined = "\n".join(f"- {item}" for item in descriptions)
    reference_lines = []
    image_index = len(descriptions) + 1
    for item in reference_candidates:
        reference_lines.append(
            f"- 参考图 {image_index}: {item['label']} | brand={item['brand'] or 'unknown'} | style={item['styleName']}"
        )
        image_index += 1

    reference_block = "\n".join(reference_lines) if reference_lines else "- 当前未命中本地参考鞋库候选，将仅基于上传图判断"
    return (
        f"{VERIFY_PROMPT_TEMPLATE}\n\n"
        f"{VERIFY_RESPONSE_GUIDE}\n\n"
        f"本次共上传 {len(descriptions)} 张图片。\n"
        f"图片信息：\n{joined}\n\n"
        f"图片顺序说明：前 {len(descriptions)} 张为用户上传图，后续为本地参考鞋款样本图。\n"
        f"本地参考候选：\n{reference_block}\n\n"
        "要求：优先将上传图与本地参考候选进行对照，只有当上传图与参考鞋款关键细节一致时才可判定为 real。"
    )


def _parse_llm_response(raw: str) -> dict[str, Any]:
    start = raw.find("{")
    end = raw.rfind("}") + 1
    if start < 0 or end <= start:
        raise ValueError("LLM response does not contain JSON")

    data = json.loads(raw[start:end])
    verdict = data.get("verdict")
    if verdict not in {"real", "suspect", "fake"}:
        raise ValueError("Invalid verdict")

    features = data.get("features")
    if not isinstance(features, list) or len(features) != 6:
        raise ValueError("Invalid feature list")

    normalized_features: list[dict[str, Any]] = []
    for feature in features:
        score = int(feature["score"])
        normalized_features.append(
            {
                "name": str(feature["name"]),
                "score": max(0, min(100, score)),
            }
        )

    confidence = int(data.get("confidence", 0))
    brand = _normalize_text(data.get("brand"))
    series = _normalize_text(data.get("series"))
    model = _normalize_text(data.get("model"))
    style_name = _normalize_text(
        data.get("styleName")
        or data.get("shoeModel")
        or data.get("skuName")
        or _compose_style_name(brand, model, data.get("colorway"))
    )
    colorway = _normalize_text(data.get("colorway"))
    style_code = _normalize_text(data.get("styleCode"))
    style_confidence = _normalize_int(data.get("styleConfidence"), fallback=confidence)
    matched_catalog = _normalize_text(data.get("matchedCatalog"))
    style_summary = _normalize_text(data.get("styleSummary"))
    authenticity_summary = _normalize_text(data.get("authenticitySummary"))
    reference_points = _normalize_string_list(data.get("referencePoints"))
    observed_highlights = _normalize_string_list(data.get("observedHighlights"))
    risk_points = _normalize_string_list(data.get("riskPoints"))
    return {
        "verdict": verdict,
        "confidence": max(0, min(100, confidence)),
        "brand": brand,
        "series": series,
        "model": model,
        "styleName": style_name,
        "shoeModel": style_name,
        "colorway": colorway,
        "styleCode": style_code,
        "styleConfidence": style_confidence,
        "matchedCatalog": matched_catalog,
        "styleSummary": style_summary,
        "authenticitySummary": authenticity_summary,
        "referencePoints": reference_points,
        "observedHighlights": observed_highlights,
        "riskPoints": risk_points,
        "features": normalized_features,
        "remark": str(data.get("remark", "")).strip(),
    }


def _normalize_text(value: Any) -> str:
    if value is None:
        return ""
    text = str(value).strip()
    if text.lower() in {"unknown", "null", "none", "n/a"}:
        return ""
    return text


def _normalize_int(value: Any, fallback: int = 0) -> int:
    try:
        return max(0, min(100, int(value)))
    except (TypeError, ValueError):
        return max(0, min(100, int(fallback)))


def _normalize_string_list(value: Any, max_items: int = 4) -> list[str]:
    if not isinstance(value, list):
        return []

    normalized: list[str] = []
    for item in value:
        text = _normalize_text(item)
        if text:
            normalized.append(text)
        if len(normalized) >= max_items:
            break
    return normalized


def _compose_style_name(brand: str, model: str, colorway: Any) -> str:
    parts = [brand, model, _normalize_text(colorway)]
    return " ".join(part for part in parts if part).strip()
