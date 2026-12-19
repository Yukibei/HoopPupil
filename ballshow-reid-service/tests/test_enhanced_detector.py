"""用 EnhancedBallDetector + TrajectoryAnalyzer 测试。"""

import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import cv2
import logging

from app.training.ball_detector_enhanced import EnhancedBallDetector
from app.training.trajectory_analyzer import TrajectoryAnalyzer

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
logger = logging.getLogger("test")

TEST_DIR = r"D:\2026\A11\参考项目\测试材料"

VIDEOS = [
    ("投篮视频.mp4", 10, 8),
    ("长投篮视频.mp4", 12, 10),
]


def test_video(filename: str, expected_total: int, expected_makes: int):
    path = os.path.join(TEST_DIR, filename)
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    logger.info("=== %s  FPS=%.1f  帧数=%d  期望: %d投%d中 ===",
                filename, fps, total_frames, expected_total, expected_makes)

    detector = EnhancedBallDetector(detect_every_n=1)
    positions = []
    frame_idx = 0
    detected = 0

    while True:
        ret, frame = cap.read()
        if not ret:
            break
        frame_idx += 1

        ball = detector.detect(frame)
        if ball:
            detected += 1
            positions.append({
                "frame": frame_idx,
                "cx": ball["x"] + ball["w"] / 2,
                "cy": ball["y"] + ball["h"] / 2,
            })

    cap.release()

    logger.info("检测帧: %d/%d (%.1f%%)", detected, total_frames,
                100*detected/max(1,total_frames))

    analyzer = TrajectoryAnalyzer(min_arc_height=0.15, min_shot_interval=2.0)
    result = analyzer.analyze(positions, fps, total_frames=total_frames)

    logger.info("--- 结果 ---")
    logger.info("投篮数: %d (期望 %d)", result.total_shots, expected_total)
    logger.info("命中: %d (期望 %d)  未中: %d  未知: %d",
                result.makes, expected_makes, result.misses, result.unknown)
    logger.info("篮筐估计: (%.3f, %.3f)", result.estimated_hoop_x, result.estimated_hoop_y)

    for i, shot in enumerate(result.shots):
        logger.info("  #%d 帧%d (%.1fs) arc=%.3f result=%s",
                     i+1, shot.peak_frame, shot.peak_time, shot.arc_height, shot.result)

    logger.info("")
    return result


if __name__ == "__main__":
    for fname, total, makes in VIDEOS:
        test_video(fname, total, makes)
