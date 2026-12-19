"""PP-TSM ONNX 推理封装。

模型输出 K400 400 类 logits，在推理端聚合为 7+1 类（7 个篮球类 + unknown）。
保留 400 类 ONNX 不动，可回滚、可调试。
"""

from __future__ import annotations

import logging
import os
import time
from pathlib import Path

import numpy as np

from app.action.label_map import ACTION_LABELS, get_action_info
from app.action.schemas import ActionPrediction
from app.action.video_preprocessor import (
    preprocess_frame_array,
    preprocess_video,
)

logger = logging.getLogger(__name__)

ACTION_MODEL_ENV = "ACTION_MODEL_PATH"
DEFAULT_MODEL_CANDIDATES = (
    "models/action/pp_tsm_basketball_7cls.onnx",
)

# ── 7+1 适配头：K400 → 篮球 7 类聚合权重 ──
# 格式: basketball_class_id → [(k400_class_id, weight), ...]
_K400_AGGREGATE: dict[int, list[tuple[int, float]]] = {
    0: [(296, 1.0)],                            # three_pointer ← shooting_basketball
    1: [(296, 0.8), (220, 0.2)],                # two_pointer ← shooting + playing
    2: [(107, 1.0)],                            # dunk ← dunking_basketball
    3: [(296, 0.7), (48, 0.3)],                 # free_throw ← shooting + throwing
    4: [(151, 0.5), (182, 0.3), (220, 0.2)],    # jump_ball ← high_jump + long_jump + playing
    5: [(107, 0.4), (220, 0.3), (151, 0.3)],    # block ← dunking + playing + high_jump
    6: [(99, 0.7), (220, 0.3)],                 # steal ← dribbling + playing
}

# ── unknown 保护阈值 ──
_MIN_CONFIDENCE = 0.45     # max_prob < 此值 → unknown
_MIN_MARGIN = 0.12         # top1 - top2 < 此值 → unknown
_UNKNOWN_CLASS_ID = 7
_UNKNOWN_ACTION_ID = -1
_UNKNOWN_ACTION_TYPE = "unknown"
_UNKNOWN_ACTION_LABEL = "非篮球事件"
_K400_BASKETBALL_SUPPORT_IDS = tuple(
    sorted({k400_id for sources in _K400_AGGREGATE.values() for k400_id, _ in sources})
)


def aggregate_k400_probs_to_scores_8(k400_probs: np.ndarray) -> np.ndarray:
    """将 K400 概率聚合为 7+1 原始得分。

    返回的前 7 维是篮球类原始得分，第 8 维是 unknown 支撑度。
    这里不把 7 个篮球类当成互斥概率，因此 unknown 不再用 1-sum(7类) 计算，
    而是使用“篮球相关源类总支撑度”的补量，避免多个头共享同一 K400 源类时被错误稀释。
    """
    bball_scores = np.zeros(7, dtype=np.float64)
    for bball_id, sources in _K400_AGGREGATE.items():
        for k400_id, weight in sources:
            if k400_id < len(k400_probs):
                bball_scores[bball_id] += k400_probs[k400_id] * weight

    basketball_support = sum(
        float(k400_probs[k400_id])
        for k400_id in _K400_BASKETBALL_SUPPORT_IDS
        if k400_id < len(k400_probs)
    )
    unknown_score = max(0.0, 1.0 - basketball_support)
    return np.append(bball_scores, unknown_score)


def build_prediction_from_scores_8(scores_8: np.ndarray) -> ActionPrediction:
    """基于 7+1 原始得分构建动作预测结果。"""
    raw_scores = np.asarray(scores_8, dtype=np.float64)
    if raw_scores.shape != (8,):
        raise ValueError(f"expected scores_8 shape (8,), got {raw_scores.shape}")

    total = float(raw_scores.sum())
    normalized_scores = raw_scores / total if total > 0 else np.array([0.0] * 7 + [1.0], dtype=np.float64)

    sorted_indices = raw_scores.argsort()[::-1]
    top1_idx = int(sorted_indices[0])
    top1_score = float(raw_scores[top1_idx])
    top2_score = float(raw_scores[sorted_indices[1]]) if len(sorted_indices) > 1 else 0.0
    margin = top1_score - top2_score

    is_unknown = (
        top1_idx == _UNKNOWN_CLASS_ID
        or top1_score < _MIN_CONFIDENCE
        or margin < _MIN_MARGIN
    )

    if is_unknown:
        action_id = _UNKNOWN_ACTION_ID
        action_type = _UNKNOWN_ACTION_TYPE
        action_label = _UNKNOWN_ACTION_LABEL
        confidence = max(float(raw_scores[_UNKNOWN_CLASS_ID]), 1.0 - min(1.0, top1_score))
    else:
        action_id = top1_idx
        action_type, action_label, _ = get_action_info(top1_idx)
        confidence = top1_score

    top_k_indices = [int(idx) for idx in sorted_indices[:5]]
    if _UNKNOWN_CLASS_ID not in top_k_indices:
        top_k_indices = top_k_indices[:4] + [_UNKNOWN_CLASS_ID]

    top_k = []
    for idx in top_k_indices:
        idx = int(idx)
        if idx == _UNKNOWN_CLASS_ID:
            top_k.append((_UNKNOWN_ACTION_TYPE, round(float(normalized_scores[idx]), 4)))
        else:
            action_type_i, _label_i, _weight_i = get_action_info(idx)
            top_k.append((action_type_i, round(float(normalized_scores[idx]), 4)))

    return ActionPrediction(
        action_id=action_id,
        action_type=action_type,
        action_label=action_label,
        confidence=round(float(confidence), 4),
        top_k=top_k,
        method="pptsm_7plus1",
    )


def resolve_model_path(
    service_root: Path,
    env_value: str = "",
) -> Path | None:
    """解析 ONNX 模型路径：环境变量 > 默认候选路径。"""
    if env_value:
        p = Path(env_value).expanduser()
        if not p.is_absolute():
            p = (service_root / p).resolve()
        if p.exists():
            return p
        logger.warning("环境变量指定的模型不存在: %s", p)

    for candidate in DEFAULT_MODEL_CANDIDATES:
        p = (service_root / candidate).resolve()
        if p.exists():
            return p

    return None


class ONNXActionPredictor:
    """PP-TSM ONNX 推理封装。

    输入：视频文件路径 或 帧序列
    输出：ActionPrediction
    """

    def __init__(
        self,
        model_path: str | Path,
        device: str = "cuda",
        num_segments: int = 8,
        target_size: tuple[int, int] = (224, 224),
    ) -> None:
        import onnxruntime as ort

        self._num_segments = num_segments
        self._target_size = target_size
        self._model_path = Path(model_path)

        providers = ["CUDAExecutionProvider", "CPUExecutionProvider"] if device == "cuda" else ["CPUExecutionProvider"]
        sess_options = ort.SessionOptions()
        sess_options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL

        self._session = ort.InferenceSession(
            str(self._model_path),
            sess_options=sess_options,
            providers=providers,
        )

        # 获取输入输出名
        self._input_name = self._session.get_inputs()[0].name
        self._output_name = self._session.get_outputs()[0].name
        self._num_classes = self._session.get_outputs()[0].shape[-1] if self._session.get_outputs()[0].shape else 7

        actual_provider = self._session.get_providers()[0] if self._session.get_providers() else "unknown"
        logger.info(
            "PP-TSM ONNX 模型已加载: path=%s provider=%s classes=%d",
            self._model_path, actual_provider, self._num_classes,
        )

    @property
    def is_ready(self) -> bool:
        return self._session is not None

    def predict_video(
        self,
        video_path: str | Path,
        clip_start: float = 0.0,
        clip_end: float = -1.0,
    ) -> ActionPrediction:
        """对视频文件做动作分类。"""
        input_tensor, fps, total_frames = preprocess_video(
            video_path,
            num_segments=self._num_segments,
            target_size=self._target_size,
            clip_start=clip_start,
            clip_end=clip_end,
        )
        return self._infer(input_tensor)

    def predict_frames(self, frames: list[np.ndarray]) -> ActionPrediction:
        """对帧数组做动作分类（帧为 RGB uint8 HWC）。"""
        input_tensor = preprocess_frame_array(
            frames,
            num_segments=self._num_segments,
            target_size=self._target_size,
        )
        return self._infer(input_tensor)

    def predict_batch(
        self,
        segments: list[dict],
    ) -> list[ActionPrediction]:
        """批量视频片段分类。

        segments: [{"video_path": str, "start_sec": float, "end_sec": float}, ...]
        """
        results = []
        for seg in segments:
            try:
                pred = self.predict_video(
                    seg["video_path"],
                    clip_start=seg.get("start_sec", 0.0),
                    clip_end=seg.get("end_sec", -1.0),
                )
                results.append(pred)
            except Exception as exc:
                logger.warning("批量推理片段失败 %s: %s", seg.get("video_path"), exc)
                results.append(ActionPrediction(
                    action_id=-1,
                    action_type="unknown",
                    action_label="识别失败",
                    confidence=0.0,
                    method="pptsm_error",
                ))
        return results

    def _infer(self, input_tensor: np.ndarray) -> ActionPrediction:
        """7+1 推理端适配头。

        1. 模型输出 K400 400 类 logits
        2. 从 400 类 softmax 概率中按聚合权重计算 7 个篮球类的得分
        3. 加 unknown (第 8 类) = 1 - basketball_support
        4. 双保护: max_prob < 0.45 或 top1-top2 < 0.12 → unknown
        """
        outputs = self._session.run(
            [self._output_name],
            {self._input_name: input_tensor},
        )
        logits = outputs[0][0]  # (400,)

        # K400 softmax
        exp_logits = np.exp(logits - np.max(logits))
        k400_probs = exp_logits / exp_logits.sum()
        scores_8 = aggregate_k400_probs_to_scores_8(k400_probs)
        return build_prediction_from_scores_8(scores_8)
