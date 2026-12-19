"""互动训练 WebSocket 路由。

支持 Roboflow 双模型检测（ball+rim+shoot+made），自动篮筐定位，
以及 made 信号驱动的进球确认。Roboflow 不可用时自动降级。
"""

from __future__ import annotations

import asyncio
import base64
import io
import json
import logging
import struct
import time
from typing import Any

import numpy as np
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from PIL import Image

from app.pose.analyzer import PoseAnalyzer
from app.training.ball_detector import BallDetector, create_ball_detector
from app.training.engine import TrainingEngine
from app.training.schemas import FrameResult, ShotResult, TrainingMode

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/training", tags=["training"])

# 需要球场感知的训练模式
_COURT_AWARE_MODES = {TrainingMode.SPOT_SHOOTING, TrainingMode.FREE_THROW}

_REALTIME_POSE_CONFIG = {
    "static_image_mode": False,
    "model_complexity": 0,
    "min_detection_confidence": 0.35,
    "min_tracking_confidence": 0.35,
}


def _decode_base64_image(image_payload: str | bytes) -> np.ndarray:
    if isinstance(image_payload, bytes):
        raw = image_payload
    else:
        if "," in image_payload:
            image_payload = image_payload.split(",", 1)[1]
        raw = base64.b64decode(image_payload)
    img = Image.open(io.BytesIO(raw)).convert("RGB")
    return np.ascontiguousarray(np.array(img)[:, :, ::-1])


async def _receive_training_message(websocket: WebSocket) -> dict[str, Any]:
    message = await websocket.receive()
    if message.get("bytes") is not None:
        frame = message["bytes"]
        if len(frame) <= 8:
            raise ValueError("Training binary frame is incomplete")
        client_ts = struct.unpack("!d", frame[:8])[0]
        return {"type": "frame", "client_ts": client_ts, "image": frame[8:]}
    text = message.get("text")
    if not text:
        raise ValueError("Training WebSocket message is empty")
    data = json.loads(text)
    if not isinstance(data, dict):
        raise ValueError("Training WebSocket message must be an object")
    return data


def _bgr_to_rgb(image_bgr: np.ndarray) -> np.ndarray:
    """将 BGR 帧转为 RGB，供姿态分析使用。"""
    return np.ascontiguousarray(image_bgr[:, :, ::-1])


def _build_realtime_pose_analyzer() -> PoseAnalyzer:
    return PoseAnalyzer(**_REALTIME_POSE_CONFIG)


def _has_detect_full(detector) -> bool:
    """检查检测器是否支持 detect_full（即 RoboflowBallDetector）。"""
    return hasattr(detector, "detect_full") and callable(detector.detect_full)


def _sync_inference_full(
    pose_analyzer: PoseAnalyzer,
    image_bgr: np.ndarray,
    ball_detector,
) -> tuple[list[dict[str, Any]], str, float, dict[str, Any] | None, Any]:
    """Roboflow 全检测推理：返回关键点 + ball_bbox + full_detections。"""
    pose = pose_analyzer.analyze(_bgr_to_rgb(image_bgr))
    keypoints = [kp.to_dict() for kp in pose.keypoints]
    ball_bbox = None
    full_detections = None

    if ball_detector is not None and ball_detector.available:
        if _has_detect_full(ball_detector):
            full_detections = ball_detector.detect_full(image_bgr)
            ball_bbox = getattr(ball_detector, "last_ball_result", None)
        else:
            ball_bbox = ball_detector.detect(image_bgr)

    return keypoints, "", 0.0, ball_bbox, full_detections


def _sync_inference(
    pose_analyzer: PoseAnalyzer,
    image_bgr: np.ndarray,
    ball_detector: BallDetector | None,
) -> tuple[list[dict[str, Any]], str, float, dict[str, Any] | None]:
    """传统推理（兼容旧路径）。"""
    pose = pose_analyzer.analyze(_bgr_to_rgb(image_bgr))
    keypoints = [kp.to_dict() for kp in pose.keypoints]
    ball_bbox = None

    if ball_detector is not None and ball_detector.available:
        ball_bbox = ball_detector.detect(image_bgr)

    return keypoints, "", 0.0, ball_bbox


def _normalize_rim_detections(rims: list, frame_h: int, frame_w: int) -> list:
    """将 rim Detection 像素坐标归一化到 [0,1]。

    BasketballDetector 的 Detection.x/y 是像素中心坐标，
    width/height 也是像素尺寸，需要归一化。
    """
    normalized = []
    for rim in rims:
        from types import SimpleNamespace
        normalized.append(SimpleNamespace(
            x=rim.x / frame_w,
            y=rim.y / frame_h,
            width=rim.width / frame_w,
            height=rim.height / frame_h,
            confidence=rim.confidence,
        ))
    return normalized


def _sync_ball_inference_full(
    ball_detector,
    image_bgr: np.ndarray,
) -> tuple[dict[str, Any] | None, Any]:
    """全检测推理（ball/ws 端点用）。"""
    if _has_detect_full(ball_detector):
        full = ball_detector.detect_full(image_bgr)
        ball_bbox = getattr(ball_detector, "last_ball_result", None)
        return ball_bbox, full
    return ball_detector.detect(image_bgr), None


def _ball_center_from_bbox(ball_bbox: dict[str, Any] | None) -> dict[str, float] | None:
    if ball_bbox is None:
        return None
    return {
        "x": float(ball_bbox["x"]) + float(ball_bbox["w"]) / 2,
        "y": float(ball_bbox["y"]) + float(ball_bbox["h"]) / 2,
    }


@router.websocket("/ws")
async def training_ws(websocket: WebSocket) -> None:
    """互动训练 WebSocket。"""
    await websocket.accept()
    logger.info("训练 WebSocket 已建立")

    try:
        pose_analyzer = _build_realtime_pose_analyzer()
    except Exception:
        logger.error("实时姿态分析器初始化失败", exc_info=True)
        await websocket.send_json({
            "type": "error",
            "message": "姿态分析服务初始化失败，请检查后端模型环境",
        })
        await websocket.close()
        return

    engine = TrainingEngine()
    ball_detector = None
    current_mode = TrainingMode.FREE_PRACTICE
    last_frame_time = time.time()
    use_full_detection = False  # 是否使用 Roboflow 全检测

    try:
        while True:
            data = await _receive_training_message(websocket)
            msg_type = data.get("type", "")

            if msg_type == "start":
                mode_str = data.get("mode", TrainingMode.FREE_PRACTICE.value)
                try:
                    current_mode = TrainingMode(mode_str)
                except ValueError:
                    current_mode = TrainingMode.FREE_PRACTICE

                difficulty = int(data.get("difficulty", 1))
                state = engine.start_session(current_mode, difficulty)

                # 需要球检测的模式: 投篮类 + 运球类
                _BALL_MODES = {
                    TrainingMode.SHOOTING_FORM,
                    TrainingMode.SPOT_SHOOTING,
                    TrainingMode.FREE_THROW,
                    TrainingMode.DRIBBLE_TOUCH,
                }
                if current_mode in _BALL_MODES:
                    if ball_detector is None:
                        ball_detector = create_ball_detector(detect_every_n=1)
                    ball_detector.reset()
                    use_full_detection = _has_detect_full(ball_detector)
                    if use_full_detection:
                        logger.info("训练模式 %s: 使用 Roboflow 全检测（ball+rim+made）", mode_str)
                else:
                    ball_detector = None
                    use_full_detection = False

                # 球场感知: 仅在投篮定点/罚球模式自动启用
                engine.set_court_aware_enabled(current_mode in _COURT_AWARE_MODES)

                last_frame_time = time.time()
                await websocket.send_json({
                    "type": "init",
                    "state": state.to_dict(),
                    "detector_type": "roboflow" if use_full_detection else "enhanced",
                })
                continue

            # 篮筐位置校准（手动模式）
            if msg_type == "set_hoop":
                hoop_x = float(data.get("x", 0.5))
                hoop_y = float(data.get("y", 0.2))
                engine.set_hoop_position(hoop_x, hoop_y)
                await websocket.send_json({
                    "type": "hoop_set",
                    "hoop_position": engine.hoop_position,
                })
                continue

            # 实时生物力学开关
            if msg_type == "set_biomechanics":
                enabled = bool(data.get("enabled", False))
                engine.set_biomechanics_enabled(enabled)
                await websocket.send_json({
                    "type": "biomechanics_set",
                    "enabled": enabled,
                })
                continue

            if msg_type == "frame":
                image_b64 = data.get("image", "")
                client_ts = float(data.get("client_ts", 0.0) or 0.0)
                frame_time_sec = client_ts / 1000.0 if client_ts > 0 else None
                if not image_b64:
                    continue

                try:
                    image_bgr = await asyncio.to_thread(_decode_base64_image, image_b64)
                except Exception:
                    logger.warning("训练帧解码失败", exc_info=True)
                    continue

                inference_started_at = time.perf_counter()

                # 根据检测器类型选择推理路径
                full_detections = None
                if use_full_detection:
                    keypoints, action_type, action_conf, ball_bbox, full_detections = (
                        await asyncio.to_thread(
                            _sync_inference_full,
                            pose_analyzer,
                            image_bgr,
                            ball_detector,
                        )
                    )
                else:
                    keypoints, action_type, action_conf, ball_bbox = (
                        await asyncio.to_thread(
                            _sync_inference,
                            pose_analyzer,
                            image_bgr,
                            ball_detector,
                        )
                    )

                server_process_ms = int((time.perf_counter() - inference_started_at) * 1000)

                # Roboflow 增强: rim 自动篮筐定位 + made 信号进球确认
                made_signal_result = None
                if full_detections is not None:
                    h, w = image_bgr.shape[:2]

                    # rim → 自动篮筐校准
                    if full_detections.rims:
                        normalized_rims = _normalize_rim_detections(full_detections.rims, h, w)
                        hoop_was_available = engine.hoop_available
                        hoop_pos = engine.update_hoop_from_rim(normalized_rims)
                        if hoop_pos is not None and not hoop_was_available:
                            await websocket.send_json({
                                "type": "hoop_auto_detected",
                                "hoop_position": hoop_pos,
                            })

                    # made → 进球确认
                    if full_detections.has_made:
                        made_signal_result = engine.report_made_signal(frame_time_sec)

                state, hit_id, shot_result, biomechanics_dict, court_position = (
                    engine.process_frame(
                        keypoints,
                        ball_bbox,
                        frame=image_bgr,
                        frame_time_sec=frame_time_sec,
                    )
                )

                # 合并 made 信号结果（如果轨迹追踪未触发但 made 信号触发了）
                if made_signal_result is not None and shot_result is None:
                    shot_result = made_signal_result

                now = time.time()
                interval = now - last_frame_time
                fps = 1.0 / interval if interval > 0 else 0.0
                last_frame_time = now

                result = FrameResult(
                    keypoints=keypoints,
                    action_type=action_type,
                    action_confidence=round(action_conf, 2),
                    ball_bbox=ball_bbox,
                    targets=[target.to_dict() for target in state.current_targets],
                    hit_target_id=hit_id,
                    state=state.to_dict(),
                    fps=round(fps, 1),
                    client_ts=client_ts,
                    server_process_ms=server_process_ms,
                    shot_result=shot_result,
                    shot_phase=engine.shot_phase if engine.hoop_available else None,
                    hoop_position=state.hoop_position,
                    biomechanics=biomechanics_dict,
                    court_position=(
                        {"court_x": court_position["court_x"],
                         "court_y": court_position["court_y"],
                         "zone": court_position["zone"]}
                        if court_position else None
                    ),
                )
                await websocket.send_json({
                    "type": "frame_result",
                    **result.to_dict(),
                })

                if hit_id is not None:
                    await websocket.send_json({
                        "type": "hit",
                        "target_id": hit_id,
                        "score": state.score,
                        "combo": state.combo,
                    })

                # 投篮结果独立推送
                if shot_result is not None:
                    attempt = engine.last_shot_attempt
                    shot_event = ShotResult(
                        result=shot_result,
                        timestamp=time.time(),
                        arc_height=(
                            attempt.arc_height if attempt else 0.0
                        ),
                        distance_zone=(
                            attempt.distance_zone if attempt else ""
                        ),
                        release_point=(
                            attempt.release_point if attempt else None
                        ),
                        peak_point=(
                            attempt.peak_point if attempt else None
                        ),
                    )
                    shot_msg = {
                        "type": "shot_result",
                        **shot_event.to_dict(),
                        "shot_stats": engine.get_shot_stats(),
                    }
                    # 附加轨迹数据（供前端抛物线拟合验证）
                    if attempt and attempt.trajectory:
                        shot_msg["trajectory"] = [
                            {"x": p.get("x", 0), "y": p.get("y", 0), "t": p.get("t", 0)}
                            for p in attempt.trajectory[-30:]
                        ]
                    # 附加球场坐标（如果可用）
                    if court_position is not None:
                        shot_msg["court_position"] = {
                            "court_x": court_position["court_x"],
                            "court_y": court_position["court_y"],
                            "zone": court_position["zone"],
                        }
                    await websocket.send_json(shot_msg)
                continue

            # 球场感知: 获取热力图 (base64 PNG)
            if msg_type == "get_heatmap":
                court = engine.court_aware
                heatmap_img = court.generate_heatmap()
                if heatmap_img is not None:
                    import cv2 as _cv2
                    _, buf = _cv2.imencode(".png", heatmap_img)
                    heatmap_b64 = base64.b64encode(buf).decode("ascii")
                    await websocket.send_json({
                        "type": "heatmap",
                        "image": f"data:image/png;base64,{heatmap_b64}",
                        "shot_count": court.shot_count,
                    })
                else:
                    await websocket.send_json({
                        "type": "heatmap",
                        "image": None,
                        "message": "投篮数据不足（需至少 2 次投篮）",
                    })
                continue

            # 球场感知: 获取投篮地图摘要
            if msg_type == "get_shot_map":
                court = engine.court_aware
                await websocket.send_json({
                    "type": "shot_map",
                    **court.to_summary(),
                })
                continue

            if msg_type == "stop":
                summary = engine.stop_session()
                await websocket.send_json({"type": "summary", **summary})
                break

    except WebSocketDisconnect:
        logger.info("训练 WebSocket 已断开")
        engine.stop_session()
    except Exception:
        logger.error("训练 WebSocket 异常", exc_info=True)
        engine.stop_session()
    finally:
        pose_analyzer.close()


@router.websocket("/ball/ws")
async def training_ball_ws(websocket: WebSocket) -> None:
    """轻量篮球检测 WebSocket，等待推理时只保留最新画面。"""
    await websocket.accept()
    logger.info("篮球检测 WebSocket 已建立")

    ball_detector = create_ball_detector(detect_every_n=1)
    if not ball_detector.available:
        await websocket.send_json({
            "type": "error",
            "message": "篮球检测模型不可用，请检查后端环境",
        })
        await websocket.close()
        return

    use_full = _has_detect_full(ball_detector)
    pending_frames: asyncio.Queue[tuple[np.ndarray, float]] = asyncio.Queue(maxsize=1)
    logger.info("篮球检测 WebSocket: 检测器=%s", "roboflow" if use_full else "enhanced")

    async def detect_latest_frames() -> None:
        try:
            while True:
                image_bgr, client_ts = await pending_frames.get()
                ball_bbox, full_detections = await asyncio.to_thread(
                    _sync_ball_inference_full, ball_detector, image_bgr,
                )
                response = {
                    "type": "ball_result",
                    "ball_bbox": ball_bbox,
                    "ball_center": _ball_center_from_bbox(ball_bbox),
                    "client_ts": client_ts,
                }

                if full_detections is not None:
                    frame_h, frame_w = image_bgr.shape[:2]
                    if full_detections.rims:
                        best_rim = max(full_detections.rims, key=lambda detection: detection.confidence)
                        response["rim_bbox"] = {
                            "x": best_rim.x / frame_w - best_rim.width / (2 * frame_w),
                            "y": best_rim.y / frame_h - best_rim.height / (2 * frame_h),
                            "w": best_rim.width / frame_w,
                            "h": best_rim.height / frame_h,
                            "confidence": round(best_rim.confidence, 3),
                        }
                    if full_detections.has_made:
                        response["made_detected"] = True

                await websocket.send_json(response)
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.error("篮球检测推理任务异常", exc_info=True)
            try:
                await websocket.close(code=1011, reason="Basketball detection failed")
            except Exception:
                pass

    detector_task = asyncio.create_task(detect_latest_frames())
    try:
        while True:
            data = await _receive_training_message(websocket)
            msg_type = data.get("type", "")

            if msg_type == "start":
                ball_detector.reset()
                await websocket.send_json({
                    "type": "init",
                    "detector_type": "roboflow" if use_full else "enhanced",
                })
                continue

            if msg_type == "frame":
                image_payload = data.get("image", "")
                client_ts = float(data.get("client_ts", 0.0) or 0.0)
                if not image_payload:
                    await websocket.close(code=1003, reason="Training frame image is missing")
                    return

                try:
                    image_bgr = await asyncio.to_thread(_decode_base64_image, image_payload)
                except Exception:
                    logger.warning("篮球检测帧解码失败", exc_info=True)
                    await websocket.close(code=1003, reason="Training frame image is invalid")
                    return

                if pending_frames.full():
                    pending_frames.get_nowait()
                pending_frames.put_nowait((image_bgr, client_ts))
                continue

            if msg_type == "stop":
                break

    except WebSocketDisconnect:
        logger.info("篮球检测 WebSocket 已断开")
    except Exception:
        logger.error("篮球检测 WebSocket 异常", exc_info=True)
    finally:
        detector_task.cancel()
        try:
            await detector_task
        except asyncio.CancelledError:
            pass
