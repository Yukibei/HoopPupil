"""球探选秀对标路由 —— 提供球探匹配和球星库查询端点。

端点:
    POST /scout/match       上传图片 -> 姿态分析 -> 四维度对标 -> LLM 评价
    GET  /scout/stars       获取全部球星列表
    GET  /scout/star/{id}   获取单个球星详情
"""

from __future__ import annotations

import io
import logging
import os
import time

import httpx
import numpy as np
from fastapi import APIRouter, File, HTTPException, UploadFile
from PIL import Image

from app.pose.analyzer import PoseAnalyzer, is_available as mp_available
from app.pose.classifier import ActionClassifier
from app.scout.body_estimator import BodyEstimator
from app.scout.schemas import ScoutResult
from app.scout.star_data import get_all_stars, get_star_by_id, get_star_summary_list
from app.scout.star_matcher import ScoutStarMatcher
from app.scout.style_classifier import StyleClassifier

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/scout", tags=["scout"])

# ---------- 模块级状态 ----------

_body_estimator: BodyEstimator | None = None
_style_classifier: StyleClassifier | None = None
_star_matcher: ScoutStarMatcher | None = None
_action_classifier: ActionClassifier | None = None
_pose_analyzer: PoseAnalyzer | None = None

# 支持的图片格式和最大文件大小
_ALLOWED_SUFFIXES = {".jpg", ".jpeg", ".png"}
_MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

# LLM 配置（复用环境变量，与 news/summarizer.py 保持一致）
_LLM_BASE_URL = os.getenv("LLM_BASE_URL", "http://localhost:11434/v1")
_LLM_API_KEY = os.getenv("LLM_API_KEY", "ollama")
_LLM_MODEL = os.getenv("LLM_MODEL", "qwen2.5:7b")
_LLM_TIMEOUT = 30.0

_SCOUT_PROMPT = """\
你是一位专业的 NBA 球探分析师。根据以下球员分析数据，撰写一段 150-300 字的球探报告。

球员数据:
- 估算身高: {height:.0f}cm，臂展: {wingspan:.0f}cm，体型: {body_type}
- 球风: {primary_style}，标签: {style_tags}
- 动作类型: {action_type}，动作评分: {action_score:.0f}
- 四维得分: 身体天赋={body_s:.0f} 技术动作={tech_s:.0f} 球风风格={style_s:.0f} 球场能力={court_s:.0f}
- 最佳对标球星: {top_star}（综合相似度 {top_sim:.0f}%）

要求:
1. 以球探专业视角评价球员潜力
2. 指出优势和需要提升的方面
3. 说明与对标球星的异同
4. 语气专业但不枯燥，使用中文
5. 不要使用 markdown 格式"""

_FALLBACK_EVALUATION = "暂无 LLM 评价（LLM 服务未响应）"


def init_scout_modules(pose_analyzer: PoseAnalyzer | None = None) -> bool:
    """初始化球探模块，供 lifespan 调用。

    参数:
        pose_analyzer: 复用已初始化的 PoseAnalyzer 实例。

    返回:
        True 初始化成功，False 失败（MediaPipe 不可用）。
    """
    global _body_estimator, _style_classifier, _star_matcher
    global _action_classifier, _pose_analyzer

    if not mp_available():
        logger.warning("MediaPipe 不可用，球探路由将返回 503")
        return False

    if pose_analyzer is not None:
        _pose_analyzer = pose_analyzer
    else:
        try:
            _pose_analyzer = PoseAnalyzer()
        except RuntimeError:
            logger.warning("PoseAnalyzer 初始化失败", exc_info=True)
            return False

    _body_estimator = BodyEstimator()
    _style_classifier = StyleClassifier()
    _star_matcher = ScoutStarMatcher(top_k=3)
    _action_classifier = ActionClassifier()

    logger.info("球探模块初始化完成 (球星库: %d 人)", len(get_all_stars()))
    return True


def cleanup_scout_modules() -> None:
    """释放球探模块资源。注意: PoseAnalyzer 由 pose_router 统一释放。"""
    global _body_estimator, _style_classifier, _star_matcher
    global _action_classifier, _pose_analyzer
    _body_estimator = None
    _style_classifier = None
    _star_matcher = None
    _action_classifier = None
    _pose_analyzer = None
    logger.info("球探模块资源已释放")


def _ensure_ready() -> None:
    """检查模块是否就绪。"""
    if _pose_analyzer is None or _body_estimator is None:
        raise HTTPException(
            status_code=503,
            detail="球探服务不可用，请检查 MediaPipe 是否正确安装",
        )


async def _validate_and_read(file: UploadFile) -> bytes:
    """校验上传文件并返回字节。"""
    filename = file.filename or ""
    suffix = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if f".{suffix}" not in _ALLOWED_SUFFIXES:
        raise HTTPException(
            status_code=400,
            detail=f"不支持的图片格式 '.{suffix}'，仅支持 {_ALLOWED_SUFFIXES}",
        )
    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="上传文件为空")
    if len(image_bytes) > _MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="文件大小超过 10MB 限制")
    return image_bytes


def _bytes_to_rgb(data: bytes) -> np.ndarray:
    """图片字节 -> RGB numpy 数组。"""
    try:
        img = Image.open(io.BytesIO(data)).convert("RGB")
        return np.array(img)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"图片解码失败: {exc}") from exc


async def _call_llm(prompt: str) -> tuple[str, str]:
    """调用 LLM 生成球探评价，返回 (评价文本, 模型名)。"""
    try:
        async with httpx.AsyncClient(timeout=_LLM_TIMEOUT) as client:
            resp = await client.post(
                f"{_LLM_BASE_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {_LLM_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": _LLM_MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.5,
                    "max_tokens": 800,
                },
            )
            resp.raise_for_status()
            data = resp.json()
            text = data["choices"][0]["message"]["content"].strip()
            return text, _LLM_MODEL
    except Exception:
        logger.warning("LLM 调用失败，使用兜底文案", exc_info=True)
        return _FALLBACK_EVALUATION, "none"


@router.post("/match")
async def scout_match(file: UploadFile = File(...)) -> dict:
    """提交球探匹配分析。

    流程: 图片 -> 姿态检测 -> 动作分类 -> 身体估算 -> 球风分类
          -> 四维度对标 -> LLM 评价 -> 返回完整报告
    """
    _ensure_ready()
    assert _pose_analyzer and _action_classifier
    assert _body_estimator and _style_classifier and _star_matcher

    image_bytes = await _validate_and_read(file)
    image_rgb = _bytes_to_rgb(image_bytes)
    start = time.perf_counter()

    # 1. 姿态检测 + 动作分类
    pose_result = _pose_analyzer.analyze(image_rgb)
    action_result = _action_classifier.classify(pose_result.keypoints)

    # 2. 身体特征估算
    body = _body_estimator.estimate(pose_result.keypoints)

    # 3. 球风分类
    style = _style_classifier.classify(
        pose_result.keypoints, action_result.action_type, action_result.action_score,
    )

    # 4. 四维度球星对标
    stars = _star_matcher.match(
        body, style, pose_result.keypoints,
        action_result.action_type, action_result.action_score,
        get_all_stars(),
    )

    # 5. 计算四维度总分
    body_s = stars[0].dimension_matches[0].score if stars else 0
    tech_s = stars[0].dimension_matches[1].score if stars else 0
    style_s = stars[0].dimension_matches[2].score if stars else 0
    court_s = stars[0].dimension_matches[3].score if stars else 0
    final = body_s * 0.4 + tech_s * 0.3 + style_s * 0.2 + court_s * 0.1

    # 6. LLM 球探评价
    top_name = stars[0].star_name_zh if stars else "未知"
    top_sim = stars[0].overall_similarity if stars else 0
    prompt = _SCOUT_PROMPT.format(
        height=body.est_height_cm, wingspan=body.est_wingspan_cm,
        body_type=body.body_type, primary_style=style.primary_style,
        style_tags=", ".join(style.style_tags),
        action_type=action_result.action_type,
        action_score=action_result.action_score,
        body_s=body_s, tech_s=tech_s, style_s=style_s, court_s=court_s,
        top_star=top_name, top_sim=top_sim,
    )
    llm_text, llm_model = await _call_llm(prompt)

    cost_ms = int((time.perf_counter() - start) * 1000)

    result = ScoutResult(
        body_estimation=body, style_profile=style,
        body_score=body_s, tech_score=tech_s,
        style_score=style_s, court_score=court_s,
        final_score=final, top_stars=stars,
        llm_evaluation=llm_text, llm_model=llm_model,
    )

    logger.info("球探分析完成: top=%s sim=%.1f cost=%dms", top_name, top_sim, cost_ms)
    resp = result.to_dict()
    resp["action_type"] = action_result.action_type
    resp["action_label"] = action_result.action_label
    resp["action_score"] = round(action_result.action_score, 1)
    resp["cost_ms"] = cost_ms
    return resp


@router.get("/stars")
async def list_stars() -> dict:
    """获取球星库列表。"""
    return {"stars": get_star_summary_list(), "total": len(get_all_stars())}


@router.get("/star/{star_id}")
async def get_star(star_id: int) -> dict:
    """获取单个球星详情。"""
    star = get_star_by_id(star_id)
    if star is None:
        raise HTTPException(status_code=404, detail=f"球星 ID={star_id} 不存在")
    return star
