"""用 HSV 颜色检测篮球 — 快速验证可行性。"""

import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import cv2
import numpy as np
import logging

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("ball_color")

TEST_DIR = r"D:\2026\A11\参考项目\测试材料"


def detect_basketball_hsv(frame: np.ndarray) -> dict | None:
    """用 HSV 颜色空间检测篮球。

    篮球颜色范围: 橙色 H=5~25, S=80~255, V=80~255
    """
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    h, w = frame.shape[:2]

    # 橙色篮球 HSV 范围（宽松）
    lower1 = np.array([3, 60, 60])
    upper1 = np.array([25, 255, 255])
    mask = cv2.inRange(hsv, lower1, upper1)

    # 形态学去噪
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)

    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    best = None
    best_score = 0

    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < 200:  # 太小，忽略
            continue

        perimeter = cv2.arcLength(cnt, True)
        if perimeter == 0:
            continue

        # 圆形度: 4*pi*area/perimeter^2, 完美圆=1
        circularity = 4 * np.pi * area / (perimeter * perimeter)
        if circularity < 0.4:  # 不够圆
            continue

        x_r, y_r, w_r, h_r = cv2.boundingRect(cnt)
        aspect = w_r / max(h_r, 1)
        if aspect < 0.5 or aspect > 2.0:  # 宽高比不合理
            continue

        # 得分 = 面积 * 圆形度
        score = area * circularity
        if score > best_score:
            best_score = score
            best = {
                "x": x_r / w,
                "y": y_r / h,
                "w": w_r / w,
                "h": h_r / h,
                "confidence": round(circularity, 3),
                "area": area,
            }

    return best


def test_video(filename: str):
    path = os.path.join(TEST_DIR, filename)
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    logger.info("=== %s  FPS=%.1f  帧数=%d ===", filename, fps, total)

    detected = 0
    frame_idx = 0
    sample_detections = []

    while True:
        ret, frame = cap.read()
        if not ret:
            break
        frame_idx += 1

        ball = detect_basketball_hsv(frame)
        if ball:
            detected += 1
            if len(sample_detections) < 20:
                sample_detections.append({
                    "frame": frame_idx,
                    "time": round(frame_idx/fps, 2),
                    "cx": round(ball["x"] + ball["w"]/2, 3),
                    "cy": round(ball["y"] + ball["h"]/2, 3),
                    "area": ball["area"],
                    "circ": ball["confidence"],
                })

    cap.release()

    logger.info("检测率: %d/%d (%.1f%%)", detected, total, 100*detected/max(1,total))
    logger.info("前20个检测样本:")
    for s in sample_detections:
        logger.info("  帧%d (%.1fs) cx=%.3f cy=%.3f area=%d circ=%.2f",
                     s["frame"], s["time"], s["cx"], s["cy"], s["area"], s["circ"])


if __name__ == "__main__":
    for f in ["投篮视频.mp4", "长投篮视频.mp4"]:
        test_video(f)
