from __future__ import annotations

import logging
import time
from dataclasses import asdict

from fastapi import APIRouter, File, UploadFile

from app.llm.prompts import build_pose_advice_prompt
from app.pose import runtime
from app.pose.feature_vector import build_embedding
from app.pose.io_utils import read_image, save_temp_video
from app.pose.posture_metrics import evaluate_posture
from app.pose.schemas import AnalyzeResponse, EmbeddingResponse, ExtractFeaturesResponse, MatchResponse
from app.pose.shooting_correction import analyze_shooting_form
from app.pose.text_codec import normalize_payload_texts

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/analyze")
async def analyze_pose(file: UploadFile = File(...)) -> dict:
    runtime.ensure_ready()
    pose_analyzer = runtime.get_pose_analyzer()
    action_classifier = runtime.get_action_classifier()
    assert pose_analyzer is not None and action_classifier is not None

    image_rgb = await read_image(file)
    start = time.perf_counter()
    pose = pose_analyzer.analyze(image_rgb)
    action = action_classifier.classify(pose.keypoints)
    cost_ms = int((time.perf_counter() - start) * 1000)
    return normalize_payload_texts(asdict(
        AnalyzeResponse(
            keypoints=[kp.to_dict() for kp in pose.keypoints],
            action_type=action.action_type,
            action_label=action.action_label,
            action_score=action.action_score,
            action_steps=action.action_steps,
            cost_ms=cost_ms,
        )
    ))


@router.post("/match")
async def match_star(file: UploadFile = File(...)) -> dict:
    runtime.ensure_ready()
    pose_analyzer = runtime.get_pose_analyzer()
    action_classifier = runtime.get_action_classifier()
    star_library = runtime.get_star_library()
    star_matcher = runtime.get_star_matcher()
    assert pose_analyzer is not None and action_classifier is not None
    assert star_library is not None and star_matcher is not None

    image_rgb = await read_image(file)
    start = time.perf_counter()
    pose = pose_analyzer.analyze(image_rgb)
    action = action_classifier.classify(pose.keypoints)
    templates = star_library.get_by_action(action.action_type) or star_library.get_all()
    matches = star_matcher.match(pose.keypoints, templates)
    cost_ms = int((time.perf_counter() - start) * 1000)
    return asdict(
        MatchResponse(
            action_type=action.action_type,
            user_keypoints=[kp.to_dict() for kp in pose.keypoints],
            top_matches=[item.to_dict() for item in matches],
            cost_ms=cost_ms,
        )
    )


@router.post("/extract-features")
async def extract_features(file: UploadFile = File(...)) -> dict:
    runtime.ensure_ready()
    pose_analyzer = runtime.get_pose_analyzer()
    assert pose_analyzer is not None

    image_rgb = await read_image(file)
    start = time.perf_counter()
    pose = pose_analyzer.analyze(image_rgb)
    cost_ms = int((time.perf_counter() - start) * 1000)
    return asdict(ExtractFeaturesResponse(keypoints=[kp.to_dict() for kp in pose.keypoints], cost_ms=cost_ms))


@router.post("/embedding")
async def embedding(file: UploadFile = File(...)) -> dict:
    runtime.ensure_ready()
    pose_analyzer = runtime.get_pose_analyzer()
    assert pose_analyzer is not None

    image_rgb = await read_image(file)
    start = time.perf_counter()
    pose = pose_analyzer.analyze(image_rgb)
    emb = build_embedding(pose.keypoints)
    cost_ms = int((time.perf_counter() - start) * 1000)
    return asdict(EmbeddingResponse(embedding=emb.vector, cost_ms=cost_ms))


@router.post("/analyze/enhanced")
async def analyze_enhanced(file: UploadFile = File(...)) -> dict:
    runtime.ensure_ready()
    pose_analyzer = runtime.get_pose_analyzer()
    action_classifier = runtime.get_action_classifier()
    safety_checker = runtime.get_safety_checker()
    stage_analyzer = runtime.get_stage_analyzer()
    assert pose_analyzer is not None and action_classifier is not None
    assert safety_checker is not None and stage_analyzer is not None

    image_rgb = await read_image(file)
    start = time.perf_counter()
    pose = pose_analyzer.analyze(image_rgb)
    kps_3d = pose_analyzer.analyze_3d(image_rgb)
    action = action_classifier.classify(pose.keypoints)
    stages = stage_analyzer.analyze_stages(kps_3d, action.action_type)
    tech_score = stage_analyzer.compute_tech_score(stages)
    diagnoses = safety_checker.check(kps_3d, action.action_type)
    safety_score = safety_checker.compute_safety_score(diagnoses)
    final_score = tech_score * 0.6 + safety_score * 0.4

    stage_dicts = [stage.to_dict() for stage in stages]
    safety_dicts = [diagnosis.to_dict() for diagnosis in diagnoses]
    llm_advice, llm_model = await _get_llm_advice(
        action.action_type,
        action.action_label,
        tech_score,
        safety_score,
        stage_dicts,
        safety_dicts,
    )
    posture_report = evaluate_posture(kps_3d, action.action_type)
    correction = analyze_shooting_form(kps_3d, action.action_type)
    cost_ms = int((time.perf_counter() - start) * 1000)

    return normalize_payload_texts({
        "keypoints": [kp.to_dict() for kp in pose.keypoints],
        "keypoints_3d": [kp.to_dict() for kp in kps_3d],
        "action_type": action.action_type,
        "action_label": action.action_label,
        "action_score": round(action.action_score, 1),
        "action_steps": action.action_steps,
        "tech_score": round(tech_score, 1),
        "safety_score": round(safety_score, 1),
        "final_score": round(final_score, 1),
        "stage_analyses": stage_dicts,
        "safety_diagnoses": safety_dicts,
        "llm_advice": llm_advice,
        "llm_model": llm_model,
        "shooting_correction": {
            "overall_grade": correction.overall_grade,
            "form_score": correction.form_score,
            "summary": correction.summary,
            "items": [
                {
                    "rule_id": item.rule_id,
                    "joint": item.joint,
                    "category": item.category,
                    "severity": item.severity,
                    "title": item.title,
                    "current_value": item.current_value,
                    "ideal_range": item.ideal_range,
                    "correction": item.correction,
                    "drill": item.drill,
                }
                for item in correction.items
            ],
        },
        "posture_metrics": {
            "overall_score": posture_report.overall_score,
            "metrics": [
                {
                    "name": metric.name,
                    "label": metric.label,
                    "value": metric.value,
                    "score": metric.score,
                    "level": metric.level,
                    "reference": metric.reference,
                    "suggestion": metric.suggestion,
                }
                for metric in posture_report.metrics
            ],
        },
        "cost_ms": cost_ms,
    })


@router.post("/analyze/video")
async def analyze_video(file: UploadFile = File(...)) -> dict:
    runtime.ensure_ready()
    video_analyzer = runtime.get_video_analyzer()
    assert video_analyzer is not None

    video_path, _ = await save_temp_video(file)
    try:
        result = await video_analyzer.analyze(video_path, source_file_name=file.filename or "")
        return normalize_payload_texts(asdict(result))
    finally:
        video_path.unlink(missing_ok=True)


async def _get_llm_advice(
    action_type: str,
    action_label: str,
    tech_score: float,
    safety_score: float,
    stage_dicts: list[dict],
    safety_dicts: list[dict],
) -> tuple[str, str]:
    llm_adapter = runtime.get_llm_adapter()
    if llm_adapter is None:
        return "未配置 LLM", "none"
    try:
        prompt = build_pose_advice_prompt(
            action_type,
            action_label,
            tech_score,
            safety_score,
            stage_dicts,
            safety_dicts,
        )
        return await llm_adapter.chat(prompt), llm_adapter.get_model_name()
    except Exception as exc:
        logger.error("LLM 调用失败: %s", exc, exc_info=True)
        return f"LLM 调用失败: {exc}", "error"
