"""用真实投篮视频测试 BallDetector + ShotTracker 管线。

用法: python tests/test_shot_tracker_video.py
"""

import sys
import os
import time

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import cv2
import logging

from app.training.ball_detector import BallDetector
from app.training.shot_tracker import ShotTracker
from app.training.hoop_detector import HoopDetector

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
logger = logging.getLogger("test_shot")

TEST_DIR = r"D:\2026\A11\参考项目\测试材料"

VIDEOS = [
    ("投篮视频.mp4", 10, 8),       # 10投8中
    ("长投篮视频.mp4", 12, 10),    # 12投10中
]


def test_video(filename: str, expected_total: int, expected_makes: int):
    path = os.path.join(TEST_DIR, filename)
    if not os.path.exists(path):
        logger.error("视频不存在: %s", path)
        return

    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    logger.info("=== 测试视频: %s  FPS=%.1f  总帧数=%d ===", filename, fps, total_frames)

    detector = BallDetector(model_path="yolo11n.pt", confidence=0.25, detect_every_n=1)
    if not detector.available:
        # 尝试默认 yolov8n
        detector = BallDetector(model_path="yolov8n.pt", confidence=0.25, detect_every_n=1)
    if not detector.available:
        logger.error("BallDetector 不可用，跳过")
        cap.release()
        return

    tracker = ShotTracker()
    hoop = HoopDetector()

    frame_idx = 0
    ball_detected_count = 0
    results_log = []
    hoop_auto_set = False

    while True:
        ret, frame = cap.read()
        if not ret:
            break
        frame_idx += 1

        now = frame_idx / fps  # 用帧时间而非 wall clock

        ball_bbox = detector.detect(frame)
        if ball_bbox is not None:
            ball_detected_count += 1

            # 自动设置篮筐：取前30帧里球的最高位置作为篮筐估计
            # （简化方案：实际应由用户标注）
            if not hoop_auto_set and frame_idx <= 60 and ball_bbox:
                # 先不设置篮筐，让 tracker 在无 hoop 下运行
                pass

        result = tracker.update(ball_bbox, hoop.position, now)
        if result:
            results_log.append({
                "frame": frame_idx,
                "time": round(now, 2),
                "result": result,
                "phase": tracker.phase.value,
            })
            logger.info("  [帧%d / %.1fs] %s", frame_idx, now, result)

    cap.release()

    stats = tracker.stats
    logger.info("--- 结果 ---")
    logger.info("球检测帧数: %d / %d (%.1f%%)", ball_detected_count, total_frames,
                100 * ball_detected_count / max(1, total_frames))
    logger.info("检测到投篮: %d (期望 %d)", stats.total_shots, expected_total)
    logger.info("命中: %d (期望 %d)", stats.makes, expected_makes)
    logger.info("未中: %d (期望 %d)", stats.misses, expected_total - expected_makes)
    logger.info("命中率: %.1f%%", stats.shot_pct)
    logger.info("事件日志: %s", results_log)
    logger.info("")

    return stats


def test_video_with_hoop_estimation(filename: str, expected_total: int, expected_makes: int):
    """第二轮测试：通过分析球的最高点来估计篮筐位置。"""
    path = os.path.join(TEST_DIR, filename)
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    logger.info("=== [带篮筐估计] 测试视频: %s ===", filename)

    detector = BallDetector(model_path="yolo11n.pt", confidence=0.25, detect_every_n=1)
    if not detector.available:
        detector = BallDetector(model_path="yolov8n.pt", confidence=0.25, detect_every_n=1)
    if not detector.available:
        logger.error("BallDetector 不可用")
        cap.release()
        return

    # 第一遍：收集球位置，估计篮筐
    ball_positions = []
    frame_idx = 0
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        frame_idx += 1
        ball_bbox = detector.detect(frame)
        if ball_bbox:
            cx = ball_bbox["x"] + ball_bbox["w"] / 2
            cy = ball_bbox["y"] + ball_bbox["h"] / 2
            ball_positions.append((frame_idx, cx, cy))

    cap.release()
    detector.reset()

    if not ball_positions:
        logger.error("未检测到任何球")
        return

    # 估算篮筐位置：球轨迹中 y 最小的区域（画面最高处）附近
    # 篮筐通常在球的最高点附近（x方向）
    sorted_by_y = sorted(ball_positions, key=lambda p: p[2])
    # 取 y 最小的前 5% 位置的中位数作为篮筐 x
    top_n = max(5, len(sorted_by_y) // 20)
    top_balls = sorted_by_y[:top_n]
    hoop_x = sorted(top_balls, key=lambda p: p[1])[len(top_balls) // 2][1]
    hoop_y = sorted(top_balls, key=lambda p: p[2])[len(top_balls) // 2][2]

    # 篮筐位置微调：篮筐应该略低于球的最高点
    hoop_y = hoop_y + 0.05  # 偏移一点

    logger.info("估计篮筐位置: x=%.3f y=%.3f", hoop_x, hoop_y)

    # 第二遍：用估计的篮筐位置跑 tracker
    hoop_det = HoopDetector()
    hoop_det.set_manual_position(
        x=max(0, hoop_x - 0.04),
        y=max(0, hoop_y - 0.02),
        width=0.08, height=0.04
    )

    tracker = ShotTracker()
    cap = cv2.VideoCapture(path)
    frame_idx = 0
    results_log = []

    while True:
        ret, frame = cap.read()
        if not ret:
            break
        frame_idx += 1
        now = frame_idx / fps
        ball_bbox = detector.detect(frame)
        result = tracker.update(ball_bbox, hoop_det.position, now)
        if result:
            results_log.append({"frame": frame_idx, "time": round(now, 2), "result": result})
            logger.info("  [帧%d / %.1fs] %s", frame_idx, now, result)

    cap.release()

    stats = tracker.stats
    logger.info("--- 结果(带篮筐) ---")
    logger.info("检测到投篮: %d (期望 %d)", stats.total_shots, expected_total)
    logger.info("命中: %d (期望 %d)", stats.makes, expected_makes)
    logger.info("未中: %d", stats.misses)
    logger.info("命中率: %.1f%%", stats.shot_pct)
    logger.info("事件: %s", results_log)
    logger.info("")
    return stats


if __name__ == "__main__":
    logger.info("========== 第一轮：无篮筐位置 ==========")
    for fname, total, makes in VIDEOS:
        test_video(fname, total, makes)

    logger.info("========== 第二轮：自动估计篮筐位置 ==========")
    for fname, total, makes in VIDEOS:
        test_video_with_hoop_estimation(fname, total, makes)
