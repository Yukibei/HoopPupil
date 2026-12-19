"""测试 CourtCalibrator 对半场图片的自动校准效果。"""

import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import cv2
import numpy as np
import logging

from app.court.calibrator import CourtCalibrator

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
logger = logging.getLogger("test_court")

TEST_DIR = r"D:\2026\A11\参考项目\测试材料"

IMAGES = ["半场图片.jpg", "半场图片2.jpg", "半场图片3.jpg"]


def imread_unicode(path: str):
    """支持中文路径的 imread。"""
    data = np.fromfile(path, dtype=np.uint8)
    return cv2.imdecode(data, cv2.IMREAD_COLOR)


def test_image(filename: str):
    path = os.path.join(TEST_DIR, filename)
    frame = imread_unicode(path)
    if frame is None:
        logger.error("无法读取: %s", path)
        return

    h, w = frame.shape[:2]
    logger.info("=== %s  尺寸=%dx%d ===", filename, w, h)

    calibrator = CourtCalibrator()
    result = calibrator.calibrate_auto(frame)

    logger.info("校准结果: success=%s source=%s", result.success, result.source)
    logger.info("  inlier_ratio=%.3f  reproj_error=%s  visible_kps=%d",
                calibrator.inlier_ratio,
                calibrator.reprojection_error,
                calibrator.visible_keypoint_count)

    if result.success and calibrator.is_calibrated:
        # 测试几个像素点到球场坐标的映射
        test_points = [
            (w * 0.5, h * 0.5, "画面中心"),
            (w * 0.25, h * 0.75, "左下"),
            (w * 0.75, h * 0.75, "右下"),
            (w * 0.5, h * 0.25, "上中"),
        ]
        for px, py, label in test_points:
            try:
                cx, cy = calibrator.transform_point(px, py)
                logger.info("  %s (%.0f,%.0f) -> 球场 (%.2f, %.2f)m", label, px, py, cx, cy)
            except Exception as e:
                logger.warning("  %s 映射失败: %s", label, e)
    else:
        logger.warning("校准失败，无法进行坐标映射")

    logger.info("")


if __name__ == "__main__":
    for img in IMAGES:
        test_image(img)
