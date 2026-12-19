"""用 HybridBallDetector + TrajectoryAnalyzer 测试真实投篮视频。"""

import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import cv2
import logging

from app.training.ball_detector_hybrid import HybridBallDetector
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

    detector = HybridBallDetector(detect_every_n=1)
    positions = []
    frame_idx = 0

    while True:
        ret, frame = cap.read()
        if not ret:
            break
        frame_idx += 1

        ball = detector.detect(frame)
        if ball:
            positions.append({
                "frame": frame_idx,
                "cx": ball["x"] + ball["w"] / 2,
                "cy": ball["y"] + ball["h"] / 2,
            })

    cap.release()

    logger.info("检测帧: %d/%d (%.1f%%)", len(positions), total_frames,
                100*len(positions)/max(1,total_frames))

    # 轨迹分析
    analyzer = TrajectoryAnalyzer(min_arc_height=0.15, min_shot_interval=1.5)
    result = analyzer.analyze(positions, fps)

    logger.info("--- 结果 ---")
    logger.info("投篮数: %d (期望 %d)  差距=%d",
                result.total_shots, expected_total, result.total_shots - expected_total)
    logger.info("命中: %d (期望 %d)", result.makes, expected_makes)
    logger.info("未中: %d  未知: %d", result.misses, result.unknown)
    logger.info("篮筐估计: (%.3f, %.3f)", result.estimated_hoop_x, result.estimated_hoop_y)

    for i, shot in enumerate(result.shots):
        logger.info("  #%d 帧%d (%.1fs) arc=%.3f result=%s  落点(%.3f,%.3f)",
                     i+1, shot.peak_frame, shot.peak_time, shot.arc_height,
                     shot.result, shot.end_x, shot.end_y)

    logger.info("")
    return result


if __name__ == "__main__":
    for fname, total, makes in VIDEOS:
        test_video(fname, total, makes)
