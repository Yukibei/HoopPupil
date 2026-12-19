from __future__ import annotations

import asyncio
import logging
import time
from collections import defaultdict
from pathlib import Path
from typing import TYPE_CHECKING

import cv2

from app.llm.prompts import build_pose_advice_prompt
from app.pose.classifier import ACTION_LABELS, ACTION_STEPS
from app.pose.posture_metrics import evaluate_posture
from app.pose.schemas import ActionResult, VideoAnalyzeResponse
from app.pose.shooting_correction import analyze_shooting_form
from app.pose.video.advanced import govern_advanced_features
from app.pose.video.frame_extractor import KeyFrameExtractor
from app.pose.video.joint_context import JointContextAnalyzer
from app.pose.video.joint_types import PoseSampleFrame
from app.pose.video.temporal_pose import (
    build_action_result_from_votes,
    decide_temporal_pose_action,
    merge_pose_vote_maps,
)

if TYPE_CHECKING:
    from app.llm.base import LLMAdapter
    from app.pose.analyzer import PoseAnalyzer
    from app.pose.classifier import ActionClassifier
    from app.pose.safety_checker import SafetyChecker
    from app.pose.stage_analyzer import StageAnalyzer

logger = logging.getLogger(__name__)

_LLM_TIMEOUT_SECONDS = 6.0
_LOCAL_FALLBACK_MODEL = "local-fallback"


class VideoAnalyzer:
    """视频动作分析编排器。"""

    def __init__(
        self,
        pose_analyzer: PoseAnalyzer,
        action_classifier: ActionClassifier,
        stage_analyzer: StageAnalyzer,
        safety_checker: SafetyChecker,
        frame_extractor: KeyFrameExtractor,
        llm_adapter: LLMAdapter | None = None,
        llm_timeout_seconds: float = _LLM_TIMEOUT_SECONDS,
        action_predictor_factory: object | None = None,
    ) -> None:
        self._pose = pose_analyzer
        self._classifier = action_classifier
        self._stage = stage_analyzer
        self._safety = safety_checker
        self._extractor = frame_extractor
        self._llm = llm_adapter
        self._llm_timeout_seconds = max(0.01, llm_timeout_seconds)
        self._joint = JointContextAnalyzer()
        self._action_predictor_factory = action_predictor_factory

    async def analyze(
        self,
        video_path: Path,
        pose_samples: list[PoseSampleFrame] | None = None,
        video_meta: tuple[float, int] | None = None,
        source_file_name: str = "",
    ) -> VideoAnalyzeResponse:
        start = time.perf_counter()
        scan_method = getattr(self._extractor, "scan", None)
        scan_result = scan_method(video_path, self._pose) if callable(scan_method) else None
        if scan_result is None:
            duration, total_frames = video_meta or self._get_video_info(video_path)
            info_done = time.perf_counter()
            key_frames = self._extractor.extract(video_path, self._pose)
            if not key_frames:
                return self._empty_response(duration, total_frames, start, source_file_name=source_file_name)
            extract_done = time.perf_counter()
            pose_samples = pose_samples or self._build_pose_samples(key_frames)
        else:
            duration, total_frames = video_meta or (scan_result.duration_sec, scan_result.total_frames)
            info_done = time.perf_counter()
            key_frames = scan_result.key_frames
            if not key_frames:
                return self._empty_response(duration, total_frames, start, source_file_name=source_file_name)
            extract_done = info_done
            pose_samples = pose_samples or self._build_pose_samples(scan_result.sampled_frames)

        temporal_pose = decide_temporal_pose_action(self._classifier, pose_samples)
        keyframe_vote_map = self._build_pose_vote_map(key_frames)
        pose_vote_map = merge_pose_vote_maps(temporal_pose.vote_map, keyframe_vote_map)

        # PP-TSM 融合：通过 factory 延迟获取动作识别器，避免启动顺序依赖
        pptsm_prediction = None
        if self._action_predictor_factory is not None:
            predictor = self._action_predictor_factory()
            if predictor is not None:
                pptsm_prediction = self._try_pptsm_fusion(video_path, pose_vote_map, predictor)
                if pptsm_prediction is not None:
                    pose_vote_map = pptsm_prediction

        pose_action = build_action_result_from_votes(pose_vote_map, temporal_pose)
        main_frame = self._select_main_frame_for_action(key_frames, pose_action.action_type)
        if main_frame is None:
            main_frame, _ = self._select_action_result(key_frames)

        joint_result = self._joint.analyze(
            video_path=video_path,
            pose_samples=pose_samples,
            pose_action=pose_action.action_type,
            pose_score=pose_action.action_score,
            pose_vote_map=pose_vote_map,
            total_frames=total_frames,
        )
        joint_done = time.perf_counter()
        final_action_type = joint_result.final_action_type or pose_action.action_type
        final_action_label = joint_result.final_action_label or pose_action.action_label
        if final_action_type != pose_action.action_type:
            main_frame = self._select_main_frame_for_action(key_frames, final_action_type)

        stage_analyses = self._stage.analyze_stages(main_frame.keypoints_3d, final_action_type)
        tech_score = self._stage.compute_tech_score(stage_analyses)
        diagnoses = self._aggregate_safety(key_frames, final_action_type)
        safety_score = self._safety.compute_safety_score(diagnoses)
        final_score = self._compute_final_score(tech_score, safety_score)
        posture_report = evaluate_posture(main_frame.keypoints_3d, final_action_type)
        correction = analyze_shooting_form(main_frame.keypoints_3d, final_action_type)
        insight_done = time.perf_counter()

        stage_dicts = [item.to_dict() for item in stage_analyses]
        diagnosis_dicts = [item.to_dict() for item in diagnoses]
        llm_advice, llm_model = await self._get_llm_advice(
            final_action_type,
            final_action_label,
            tech_score,
            safety_score,
            stage_dicts,
            diagnosis_dicts,
        )
        llm_done = time.perf_counter()
        cost_ms = int((time.perf_counter() - start) * 1000)

        logger.info(
            "video analyze done: action=%s tech=%.1f safety=%.1f final=%.1f key_frames=%d cost=%dms",
            final_action_type,
            tech_score,
            safety_score,
            final_score,
            len(key_frames),
            cost_ms,
        )
        logger.info(
            "video analyze timing: info=%dms extract=%dms joint=%dms insight=%dms llm=%dms",
            int((info_done - start) * 1000),
            int((extract_done - info_done) * 1000),
            int((joint_done - extract_done) * 1000),
            int((insight_done - joint_done) * 1000),
            int((llm_done - insight_done) * 1000),
        )

        advanced_features = govern_advanced_features(source_file_name, joint_result.advanced_features)

        return VideoAnalyzeResponse(
            key_frames=[frame.to_dict() for frame in key_frames],
            action_type=final_action_type,
            action_label=final_action_label,
            action_steps=ACTION_STEPS.get(final_action_type, []),
            tech_score=round(tech_score, 1),
            safety_score=round(safety_score, 1),
            final_score=round(final_score, 1),
            stage_analyses=stage_dicts,
            safety_diagnoses=diagnosis_dicts,
            posture_metrics={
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
            shooting_correction={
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
            action_candidates=joint_result.action_candidates,
            joint_evidence=joint_result.joint_evidence,
            speed_heatmap=joint_result.heatmap_overview,
            advanced_features=advanced_features,
            source_file_name=source_file_name,
            llm_advice=llm_advice,
            llm_model=llm_model,
            video_duration=round(duration, 2),
            total_frames=total_frames,
            cost_ms=cost_ms,
        )

    def _build_pose_vote_map(self, key_frames: list) -> dict[str, float]:
        score_actions = getattr(self._classifier, "score_actions", None)
        if not callable(score_actions):
            return {}

        votes: dict[str, float] = defaultdict(float)
        weights: dict[str, float] = defaultdict(float)
        for frame in key_frames:
            weight = 1.0 + max(0.0, frame.change_score) * 4.0
            score_map = score_actions(frame.pose_result.keypoints)
            for action, score in score_map.items():
                votes[action] += score * weight
                weights[action] += weight
        return {action: votes[action] / max(weights[action], 1e-8) for action in votes}

    def _build_pose_samples(self, key_frames: list) -> list[PoseSampleFrame]:
        return [
            PoseSampleFrame(
                frame_index=frame.frame_index,
                timestamp_sec=frame.timestamp_sec,
                keypoints=frame.pose_result.keypoints,
            )
            for frame in key_frames
        ]

    def _select_main_frame_for_action(self, key_frames: list, action_type: str):
        score_actions = getattr(self._classifier, "score_actions", None)
        if not key_frames:
            return None
        if not callable(score_actions):
            return key_frames[0]
        return max(
            key_frames,
            key=lambda frame: (
                score_actions(frame.pose_result.keypoints).get(action_type, 0.0),
                frame.change_score,
            ),
        )

    def _select_action_result(self, key_frames: list) -> tuple[object, ActionResult]:
        votes: dict[str, float] = defaultdict(float)
        weights: dict[str, float] = defaultdict(float)
        counts: dict[str, int] = defaultdict(int)
        predictions: list[tuple[object, ActionResult, float, dict[str, float]]] = []
        score_actions = getattr(self._classifier, "score_actions", None)

        for frame in key_frames:
            prediction = self._classifier.classify(frame.pose_result.keypoints)
            weight = 1.0 + max(0.0, frame.change_score) * 4.0

            if callable(score_actions):
                avg_conf = sum(kp.confidence for kp in frame.pose_result.keypoints) / max(len(frame.pose_result.keypoints), 1)
                score_map = score_actions(frame.pose_result.keypoints)
                for action, raw_score in score_map.items():
                    votes[action] += raw_score * avg_conf * 100.0 * weight
                    weights[action] += weight
                    if raw_score >= 0.15:
                        counts[action] += 1
                predictions.append((frame, prediction, weight, score_map))
                continue

            votes[prediction.action_type] += prediction.action_score * weight
            weights[prediction.action_type] += weight
            counts[prediction.action_type] += 1
            predictions.append((frame, prediction, weight, {prediction.action_type: prediction.action_score / 100.0}))

        if not predictions:
            return key_frames[0], ActionResult("unknown", "未知", 0.0, [])

        best_action = max(votes, key=lambda action: (votes[action], counts[action]))
        candidates = [item for item in predictions if item[3].get(best_action, 0.0) > 0] or predictions
        main_frame, main_prediction, _, _ = max(
            candidates,
            key=lambda item: (
                item[3].get(best_action, item[1].action_score / 100.0),
                item[2],
            ),
        )
        avg_score = votes[best_action] / max(weights[best_action], 1e-8)
        return main_frame, ActionResult(
            action_type=best_action,
            action_label=ACTION_LABELS.get(best_action, main_prediction.action_label),
            action_score=round(avg_score, 1),
            action_steps=ACTION_STEPS.get(best_action, main_prediction.action_steps),
        )

    def _aggregate_safety(self, key_frames: list, action_type: str) -> list:
        from app.pose.schemas import SafetyDiagnosis

        worst: dict[str, SafetyDiagnosis] = {}
        risk_order = {"high": 3, "medium": 2, "low": 1}
        for frame in key_frames:
            for diagnosis in self._safety.check(frame.keypoints_3d, action_type):
                current = worst.get(diagnosis.joint_name)
                if current is None or risk_order.get(diagnosis.risk_level, 0) > risk_order.get(current.risk_level, 0):
                    worst[diagnosis.joint_name] = diagnosis
        return list(worst.values())

    async def _get_llm_advice(
        self,
        action_type: str,
        action_label: str,
        tech_score: float,
        safety_score: float,
        stage_dicts: list[dict],
        safety_dicts: list[dict],
    ) -> tuple[str, str]:
        if self._llm is None:
            return "未配置 LLM，暂不生成个性化建议", "none"
        try:
            prompt = build_pose_advice_prompt(
                action_type,
                action_label,
                tech_score,
                safety_score,
                stage_dicts,
                safety_dicts,
            )
            return await self._llm.chat(prompt), self._llm.get_model_name()
        except Exception as exc:
            logger.error("LLM call failed: %s", exc, exc_info=True)
            return f"LLM 调用失败：{exc}", "error"

    async def _get_llm_advice(
        self,
        action_type: str,
        action_label: str,
        tech_score: float,
        safety_score: float,
        stage_dicts: list[dict],
        safety_dicts: list[dict],
    ) -> tuple[str, str]:
        fallback = self._build_local_advice(
            action_type,
            action_label,
            tech_score,
            safety_score,
            stage_dicts,
            safety_dicts,
        )
        if self._llm is None:
            return fallback, _LOCAL_FALLBACK_MODEL

        prompt = build_pose_advice_prompt(
            action_type,
            action_label,
            tech_score,
            safety_score,
            stage_dicts,
            safety_dicts,
        )
        try:
            reply = await asyncio.wait_for(
                self._llm.chat(prompt),
                timeout=self._llm_timeout_seconds,
            )
            return reply, self._llm.get_model_name()
        except asyncio.TimeoutError:
            logger.warning(
                "LLM advice timeout after %.2fs, fallback to local rules",
                self._llm_timeout_seconds,
            )
        except Exception as exc:
            logger.error("LLM call failed: %s", exc, exc_info=True)
        return fallback, _LOCAL_FALLBACK_MODEL

    @staticmethod
    def _build_local_advice(
        action_type: str,
        action_label: str,
        tech_score: float,
        safety_score: float,
        stage_dicts: list[dict],
        safety_dicts: list[dict],
    ) -> str:
        stage_focus = VideoAnalyzer._build_stage_focus(stage_dicts)
        safety_focus = VideoAnalyzer._build_safety_focus(safety_dicts)
        training_focus = VideoAnalyzer._build_training_focus(action_type, tech_score, safety_score)
        return "\n".join([
            f"{action_label}训练建议已切换为本地快速模式。",
            f"1. 当前技术分 {tech_score:.0f}，安全分 {safety_score:.0f}，先优先处理最影响稳定性的环节。",
            f"2. {stage_focus}",
            f"3. {safety_focus}",
            f"4. {training_focus}",
        ])

    @staticmethod
    def _build_stage_focus(stage_dicts: list[dict]) -> str:
        if not stage_dicts:
            return "暂未提取到稳定阶段结果，建议上传完整连贯动作视频后再对比阶段差异。"

        sorted_items = sorted(
            stage_dicts,
            key=lambda item: float(item.get("user_score", 100.0)),
        )[:2]
        details = []
        for item in sorted_items:
            stage_name = item.get("stage_name", "关键阶段")
            suggestion = item.get("suggestion") or item.get("deviation") or "保持动作连贯"
            details.append(f"{stage_name}重点看“{suggestion}”")
        return "分阶段优先项: " + "；".join(details) + "。"

    @staticmethod
    def _build_safety_focus(safety_dicts: list[dict]) -> str:
        if not safety_dicts:
            return "当前未发现明显高风险关节，训练时继续保持发力顺序和落地缓冲。"

        risk_order = {"high": 3, "medium": 2, "low": 1}
        risky_items = sorted(
            safety_dicts,
            key=lambda item: risk_order.get(str(item.get("risk_level", "low")), 0),
            reverse=True,
        )
        risky_items = [
            item for item in risky_items
            if str(item.get("risk_level", "low")) in {"high", "medium"}
        ][:2]
        if not risky_items:
            return "关节风险整体可控，注意连续训练后不要让动作节奏散掉。"

        details = []
        for item in risky_items:
            joint = item.get("joint_name", "关节")
            suggestion = item.get("suggestion") or "控制动作幅度"
            details.append(f"{joint}注意“{suggestion}”")
        return "关节安全优先项: " + "；".join(details) + "。"

    @staticmethod
    def _build_training_focus(action_type: str, tech_score: float, safety_score: float) -> str:
        drill_map = {
            "shoot": "先做近筐定点和单手拨球，确认出手轨迹稳定后再提速。",
            "dribble": "先做低重心弱侧控球，再加变向和提速，避免节奏一快就丢控制。",
            "pass": "先做胸前传和击地传的连续重复，再加入移动中出手。",
            "defend": "先做滑步和重心控制，再增加横移反应和封堵时机。",
            "layup": "先做收球两步和单脚起跳衔接，再加入对抗和左右手切换。",
            "dunk": "先做助跑起跳和空中收腹控制，再逐步提升爆发。",
        }
        if tech_score < 70:
            return "先降速重复完整动作，优先保证动作链连续，再进入强度训练。"
        if safety_score < 75:
            return "训练后半段重点看落地缓冲和关节对位，避免疲劳后动作变形。"
        return drill_map.get(action_type, "保持完整动作节奏，先稳定动作再提升速度和强度。")

    def _try_pptsm_fusion(
        self,
        video_path: Path,
        current_vote_map: dict[str, float],
        predictor: object,
    ) -> dict[str, float] | None:
        """尝试用 PP-TSM 融合投票结果。失败时返回 None。"""
        try:
            from app.action.fusion import fuse_with_temporal

            prediction = predictor.predict_video(video_path)
            fused = fuse_with_temporal(current_vote_map, prediction)
            logger.info(
                "PP-TSM 融合完成: pptsm=%s(%.3f) → fused_best=%s",
                prediction.action_type,
                prediction.confidence,
                max(fused, key=fused.get) if fused else "none",
            )
            return fused
        except Exception as exc:
            logger.warning("PP-TSM 融合跳过: %s", exc)
            return None

    @staticmethod
    def _compute_final_score(tech: float, safety: float) -> float:
        return tech * 0.6 + safety * 0.4

    @staticmethod
    def _get_video_info(video_path: Path) -> tuple[float, int]:
        capture = cv2.VideoCapture(str(video_path))
        if not capture.isOpened():
            return 0.0, 0
        fps = capture.get(cv2.CAP_PROP_FPS) or 30.0
        total = int(capture.get(cv2.CAP_PROP_FRAME_COUNT))
        capture.release()
        return (total / fps if fps > 0 else 0.0), total

    @staticmethod
    def _empty_response(
        duration: float,
        total_frames: int,
        start: float,
        *,
        source_file_name: str = "",
    ) -> VideoAnalyzeResponse:
        cost_ms = int((time.perf_counter() - start) * 1000)
        return VideoAnalyzeResponse(
            key_frames=[],
            action_type="unknown",
            action_label="未识别",
            tech_score=0.0,
            safety_score=100.0,
            final_score=40.0,
            stage_analyses=[],
            safety_diagnoses=[],
            advanced_features=None,
            source_file_name=source_file_name,
            llm_advice="未检测到有效动作，请上传更清晰的完整视频片段",
            llm_model="none",
            video_duration=round(duration, 2),
            total_frames=total_frames,
            cost_ms=cost_ms,
        )
