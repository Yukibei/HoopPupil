"""投篮分析核心引擎：抽帧 → 姿态检测 → 投篮筛选 → 特征提取 → 聚类 → 区域映射。"""

from __future__ import annotations

import base64
import io
import logging
import time
from pathlib import Path

import numpy as np
from PIL import Image

from app.pose.analyzer import PoseAnalyzer, is_available as pose_available
from app.pose.classifier import ActionClassifier
from app.pose.schemas import Keypoint
from app.routers.video_router import _extract_frames
from app.shot.schemas import ClusterInfo, ShotAnalysisResult, ShotEvent
from app.shot.zone_mapper import map_to_zone

logger = logging.getLogger(__name__)

VIDEO_EXTENSIONS = {".mp4", ".avi", ".mov", ".mkv"}
CLUSTER_SIM_THRESHOLD = 0.78
SHOOT_SCORE_MIN = 30


def _keypoints_to_dict(kps: list[Keypoint]) -> dict[str, Keypoint]:
    return {kp.name: kp for kp in kps}


def _hip_center(kp_map: dict[str, Keypoint]) -> tuple[float, float] | None:
    lh = kp_map.get("left_hip")
    rh = kp_map.get("right_hip")
    if not lh or not rh or (lh.confidence < 0.3 and rh.confidence < 0.3):
        return None
    return ((lh.x + rh.x) / 2, (lh.y + rh.y) / 2)


def _bbox_from_keypoints(
    kp_map: dict[str, Keypoint],
    img_w: int,
    img_h: int,
    padding: float = 0.08,
) -> tuple[int, int, int, int] | None:
    """从关键点计算人体边界框，返回 (x_min, y_min, x_max, y_max) 像素坐标。"""
    xs = []
    ys = []
    for kp in kp_map.values():
        if kp.confidence > 0.2:
            xs.append(kp.x)
            ys.append(kp.y)
    if not xs or not ys:
        return None
    x_min = max(0.0, min(xs) - padding)
    x_max = min(1.0, max(xs) + padding)
    y_min = max(0.0, min(ys) - padding)
    y_max = min(1.0, max(ys) + padding)
    if x_max <= x_min or y_max <= y_min:
        return None
    return (
        int(x_min * img_w),
        int(y_min * img_h),
        int(x_max * img_w),
        int(y_max * img_h),
    )


def _crop_person(img: Image.Image, bbox: tuple[int, int, int, int]) -> Image.Image:
    """按 bbox 裁剪，保证最小尺寸。"""
    x1, y1, x2, y2 = bbox
    w, h = x2 - x1, y2 - y1
    if w < 32 or h < 32:
        return img.crop((max(0, x1), max(0, y1), min(img.width, x2), min(img.height, y2)))
    return img.crop(bbox)


def _img_to_base64(img: Image.Image, size: tuple[int, int] | None = (120, 160)) -> str:
    """将 PIL 图转为 base64 JPEG，可选缩放到 size。"""
    if size:
        img = img.copy()
        img.thumbnail(size, Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=75)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def _greedy_cluster(features: list[np.ndarray], threshold: float) -> list[int]:
    """贪心聚类：返回每个特征的 cluster_id。"""
    if not features:
        return []
    feats = np.array(features, dtype=np.float32)
    # L2 归一化
    norms = np.linalg.norm(feats, axis=1, keepdims=True)
    norms = np.where(norms > 1e-8, norms, 1.0)
    feats = feats / norms

    labels: list[int] = []
    centers: list[np.ndarray] = []
    center_counts: list[int] = []

    for i in range(len(feats)):
        f = feats[i]
        best_j = -1
        best_sim = -1.0
        for j, c in enumerate(centers):
            sim = float(np.dot(c, f))
            if sim > best_sim:
                best_sim = sim
                best_j = j
        if best_j >= 0 and best_sim >= threshold:
            labels.append(best_j)
            # 更新中心（累加后归一化）
            centers[best_j] = centers[best_j] + f
            center_counts[best_j] += 1
            cn = np.linalg.norm(centers[best_j])
            if cn > 1e-8:
                centers[best_j] = centers[best_j] / cn
            logger.debug("特征 %d → 聚类 %d (相似度 %.3f)", i, best_j, best_sim)
        else:
            new_id = len(centers)
            labels.append(new_id)
            centers.append(f.copy())
            center_counts.append(1)
            logger.debug(
                "特征 %d → 新聚类 %d (最高相似度 %.3f < 阈值 %.2f)",
                i, new_id, best_sim, threshold,
            )

    logger.info("聚类完成: %d 个特征 → %d 个聚类 (阈值=%.2f)", len(feats), len(centers), threshold)
    return labels


class ShotAnalyzer:
    """投篮分析器：依赖 PoseAnalyzer、ActionClassifier、ReID Adapter，可选 PP-TSM。"""

    def __init__(
        self,
        pose_analyzer: PoseAnalyzer | None,
        action_classifier: ActionClassifier,
        adapter: object,
        frame_interval: int = 15,
        action_predictor: object | None = None,
    ) -> None:
        self.pose_analyzer = pose_analyzer
        self.action_classifier = action_classifier
        self.adapter = adapter
        self.frame_interval = frame_interval
        self.action_predictor = action_predictor

    def analyze_video(
        self,
        video_path: Path,
        include_frame_images: bool = True,
    ) -> ShotAnalysisResult:
        """分析视频，返回投篮事件和聚类结果。"""
        start_time = time.perf_counter()
        events: list[ShotEvent] = []
        features_list: list[np.ndarray] = []

        if not pose_available() or self.pose_analyzer is None:
            logger.warning("姿态分析不可用，跳过投篮检测")
            return ShotAnalysisResult(
                events=[],
                clusters=[],
                total_frames_processed=0,
                total_shots_detected=0,
                cost_ms=int((time.perf_counter() - start_time) * 1000),
            )

        frames = _extract_frames(video_path, max(1, self.frame_interval))
        total_frames = len(frames)

        # 收集投篮帧: (frame_index, timestamp_sec, action_score, hip_x, hip_y, zone_code, frame_b64)
        shot_frames: list[tuple[int, float, float, float, float, str, str | None]] = []

        for frame_idx, ts, pil_img in frames:
            arr = np.array(pil_img)
            if arr.ndim != 3:
                continue
            pose_result = self.pose_analyzer.analyze(arr)
            if not pose_result.keypoints:
                continue
            action = self.action_classifier.classify(pose_result.keypoints)
            if action.action_type != "shoot" or action.action_score < SHOOT_SCORE_MIN:
                continue

            kp_map = _keypoints_to_dict(pose_result.keypoints)
            hip = _hip_center(kp_map)
            if hip is None:
                continue
            hip_x, hip_y = hip
            zone_code = map_to_zone(hip_x, hip_y)

            img_w, img_h = pil_img.size
            bbox = _bbox_from_keypoints(kp_map, img_w, img_h)
            if bbox is None:
                crop_img = pil_img
            else:
                crop_img = _crop_person(pil_img, bbox)

            # 提取 ReID 特征
            try:
                feats = self.adapter.extract_features([crop_img])
                if feats is not None and feats.shape[0] > 0:
                    features_list.append(feats[0].astype(np.float32))
                else:
                    feat_dim = features_list[0].shape[0] if features_list else 512
                    features_list.append(np.zeros(feat_dim, dtype=np.float32))
            except Exception as e:
                logger.warning("ReID 特征提取失败: %s", e)
                feat_dim = features_list[0].shape[0] if features_list else 512
                features_list.append(np.zeros(feat_dim, dtype=np.float32))

            frame_b64 = _img_to_base64(crop_img) if include_frame_images else None
            shot_frames.append(
                (frame_idx, ts, action.action_score, hip_x, hip_y, zone_code, frame_b64, arr)
            )

        # 聚类
        cluster_ids: list[int] = []
        if features_list:
            cluster_ids = _greedy_cluster(features_list, CLUSTER_SIM_THRESHOLD)

        # PP-TSM 二次确认：对检测到的投篮帧取前后时间窗口做片段级分类
        pptsm_details: dict[int, tuple[str, str, float]] = {}  # frame_idx -> (type, label, conf)
        if self.action_predictor is not None and shot_frames:
            pptsm_details = self._pptsm_classify_shots(shot_frames, video_path)

        # 构建事件
        for i, (frame_idx, ts, score, hx, hy, zc, fb64, _arr) in enumerate(shot_frames):
            cid = cluster_ids[i] if i < len(cluster_ids) else 0
            detail = pptsm_details.get(frame_idx)
            events.append(
                ShotEvent(
                    frame_index=frame_idx,
                    timestamp_sec=ts,
                    cluster_id=cid,
                    zone_code=zc,
                    action_score=score,
                    hip_x=hx,
                    hip_y=hy,
                    frame_img_base64=fb64,
                    shot_detail_type=detail[0] if detail else None,
                    shot_detail_label=detail[1] if detail else None,
                    shot_detail_confidence=detail[2] if detail else None,
                )
            )

        # 构建聚类信息（每个 cluster 取第一张代表图）
        cluster_rep: dict[int, str] = {}
        for ev in events:
            if ev.cluster_id not in cluster_rep and ev.frame_img_base64:
                cluster_rep[ev.cluster_id] = ev.frame_img_base64

        clusters = []
        for cid in sorted(set(e.cluster_id for e in events)):
            count = sum(1 for e in events if e.cluster_id == cid)
            clusters.append(
                ClusterInfo(
                    cluster_id=cid,
                    count=count,
                    representative_frame_base64=cluster_rep.get(cid),
                )
            )

        cost_ms = int((time.perf_counter() - start_time) * 1000)
        logger.info(
            "投篮分析完成: %d 帧, %d 次投篮, %d 聚类, 耗时 %dms",
            total_frames, len(events), len(clusters), cost_ms,
        )
        return ShotAnalysisResult(
            events=events,
            clusters=clusters,
            total_frames_processed=total_frames,
            total_shots_detected=len(events),
            cost_ms=cost_ms,
        )

    # PP-TSM 投篮细分：前后窗口采样帧数
    _PPTSM_WINDOW_SEC = 2.0
    _PPTSM_MAX_WINDOW_FRAMES = 24

    def _pptsm_classify_shots(
        self,
        shot_frames: list[tuple],
        video_path: Path,
    ) -> dict[int, tuple[str, str, float]]:
        """用 PP-TSM 对投篮帧做片段级细分类型识别。

        取每个投篮帧前后 _PPTSM_WINDOW_SEC 秒的视频片段，
        送入 PP-TSM 做时序分类，避免单帧重复退化。

        Returns:
            {frame_idx: (detail_type, detail_label, confidence)}
        """
        import cv2

        cap = cv2.VideoCapture(str(video_path))
        if not cap.isOpened():
            logger.warning("PP-TSM 细分: 无法打开视频 %s", video_path)
            return {}

        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        total_frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        details: dict[int, tuple[str, str, float]] = {}

        for frame_idx, ts, _score, _hx, _hy, _zc, _fb64, _arr in shot_frames:
            try:
                # 计算前后窗口帧范围
                window_start = max(0, int((ts - self._PPTSM_WINDOW_SEC) * fps))
                window_end = min(total_frame_count, int((ts + self._PPTSM_WINDOW_SEC) * fps))
                window_len = window_end - window_start

                if window_len < 4:
                    continue

                # 均匀采样，最多 _PPTSM_MAX_WINDOW_FRAMES 帧
                if window_len > self._PPTSM_MAX_WINDOW_FRAMES:
                    sample_indices = np.linspace(window_start, window_end - 1,
                                                 self._PPTSM_MAX_WINDOW_FRAMES, dtype=int)
                else:
                    sample_indices = range(window_start, window_end)

                frames_rgb = []
                for idx in sample_indices:
                    cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
                    ret, frame = cap.read()
                    if ret:
                        frames_rgb.append(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))

                if len(frames_rgb) < 4:
                    continue

                prediction = self.action_predictor.predict_frames(frames_rgb)
                if prediction.action_id < 0 or prediction.action_type == "unknown":
                    continue
                if prediction.confidence >= 0.4:
                    details[frame_idx] = (
                        prediction.action_type,
                        prediction.action_label,
                        prediction.confidence,
                    )
            except Exception as exc:
                logger.debug("PP-TSM 投篮细分失败 frame=%d: %s", frame_idx, exc)

        cap.release()
        if details:
            logger.info("PP-TSM 投篮细分: %d/%d 帧成功 (窗口=±%.1fs)",
                         len(details), len(shot_frames), self._PPTSM_WINDOW_SEC)
        return details
