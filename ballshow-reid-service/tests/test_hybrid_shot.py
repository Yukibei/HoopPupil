"""用 HybridBallDetector + ShotTracker 测试真实投篮视频。"""

import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import cv2
import logging

from app.training.ball_detector_hybrid import HybridBallDetector
from app.training.shot_tracker import ShotTracker
from app.training.hoop_detector import HoopDetector

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
logger = logging.getLogger("test")

TEST_DIR = r"D:\2026\A11\参考项目\测试材料"

VIDEOS = [
    ("投篮视频.mp4", 10, 8),
    ("长投篮视频.mp4", 12, 10),
]


def analyze_trajectory(positions: list[dict], fps: float):
    """分析球轨迹，输出 y 坐标变化模式。"""
    if len(positions) < 2:
        return

    # 找显著的上升-下降周期（潜在投篮）
    cycles = []
    i = 0
    while i < len(positions) - 1:
        # 找上升起点
        if positions[i+1]["cy"] < positions[i]["cy"] - 0.01:
            start = i
            peak = i + 1
            # 找最高点
            while peak + 1 < len(positions) and positions[peak+1]["cy"] <= positions[peak]["cy"] + 0.005:
                peak += 1
            arc = positions[start]["cy"] - positions[peak]["cy"]
            if arc > 0.03:  # 至少有3%画面高度的弧
                cycles.append({
                    "start_frame": positions[start]["frame"],
                    "peak_frame": positions[peak]["frame"],
                    "start_y": positions[start]["cy"],
                    "peak_y": positions[peak]["cy"],
                    "arc": round(arc, 3),
                    "start_time": round(positions[start]["frame"]/fps, 1),
                })
            i = peak + 1
        else:
            i += 1

    logger.info("检测到 %d 个上升弧 (潜在投篮):", len(cycles))
    for c in cycles:
        logger.info("  帧%d (%.1fs) arc=%.3f y: %.3f -> %.3f",
                     c["start_frame"], c["start_time"], c["arc"],
                     c["start_y"], c["peak_y"])
    return cycles


def test_video(filename: str, expected_total: int, expected_makes: int):
    path = os.path.join(TEST_DIR, filename)
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    logger.info("=== %s  FPS=%.1f  帧数=%d ===", filename, fps, total_frames)

    detector = HybridBallDetector(detect_every_n=1)
    tracker = ShotTracker()

    frame_idx = 0
    detected_count = 0
    positions = []
    results_log = []

    while True:
        ret, frame = cap.read()
        if not ret:
            break
        frame_idx += 1
        now = frame_idx / fps

        ball = detector.detect(frame)
        if ball:
            detected_count += 1
            cx = ball["x"] + ball["w"] / 2
            cy = ball["y"] + ball["h"] / 2
            positions.append({"frame": frame_idx, "cx": cx, "cy": cy})

        result = tracker.update(ball, None, now)  # 无篮筐先测
        if result:
            results_log.append({"frame": frame_idx, "time": round(now, 2), "result": result})
            logger.info("  [帧%d / %.1fs] %s", frame_idx, now, result)

    cap.release()
    stats = tracker.stats

    logger.info("--- 检测统计 ---")
    logger.info("球检测帧: %d/%d (%.1f%%)", detected_count, total_frames,
                100*detected_count/max(1,total_frames))
    logger.info("Tracker 检测投篮: %d (期望 %d)", stats.total_shots, expected_total)
    logger.info("命中: %d / 未中: %d", stats.makes, stats.misses)

    # 分析轨迹找投篮弧
    logger.info("--- 轨迹分析 ---")
    cycles = analyze_trajectory(positions, fps)

    logger.info("")
    return stats, positions, cycles


if __name__ == "__main__":
    for fname, total, makes in VIDEOS:
        test_video(fname, total, makes)
