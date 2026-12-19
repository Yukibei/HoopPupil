from __future__ import annotations

import argparse
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.court.calibrator import CourtCalibrator
from app.court.support.calibration.geometry import compute_reprojection_error
from app.court.support.court_keypoints import FULL_COURT_KEYPOINTS


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Inspect left/right half-court candidate scoring on a specific frame.")
    parser.add_argument("--video", required=True)
    parser.add_argument("--frame-idx", type=int, default=0)
    parser.add_argument("--court-side", choices=("auto", "left", "right"), default="auto")
    return parser


def main() -> None:
    args = build_parser().parse_args()
    video_path = Path(args.video).resolve()
    cap = cv2.VideoCapture(str(video_path))
    cap.set(cv2.CAP_PROP_POS_FRAMES, args.frame_idx)
    ok, frame = cap.read()
    cap.release()
    if not ok or frame is None:
        raise SystemExit(f"Failed to read frame {args.frame_idx}: {video_path}")

    calibrator = CourtCalibrator()
    detector = calibrator._get_keypoint_detector()
    if detector is None:
        raise SystemExit(calibrator._keypoint_detector_error or "No detector available")
    prediction = detector.predict(frame)
    if prediction is None:
        raise SystemExit("No keypoints detected")

    left_img: list[tuple[float, float]] = []
    left_court: list[tuple[float, float]] = []
    right_img: list[tuple[float, float]] = []
    right_court: list[tuple[float, float]] = []
    left_conf = 0.0
    right_conf = 0.0
    mid_count = 0
    for kp_id, (img_x, img_y, conf) in enumerate(prediction.points):
        if conf <= 0:
            continue
        court_pt = FULL_COURT_KEYPOINTS[kp_id]
        if kp_id in calibrator._MIDCOURT_IDS:
            mid_count += 1
        elif kp_id <= calibrator._LEFT_MAX_ID:
            left_img.append((img_x, img_y))
            left_court.append(court_pt)
            left_conf += float(conf)
        else:
            right_img.append((img_x, img_y))
            right_court.append(court_pt)
            right_conf += float(conf)

    print(f"frame_idx={args.frame_idx} size={frame.shape[1]}x{frame.shape[0]}")
    print(f"left={len(left_img)} conf={left_conf:.3f} right={len(right_img)} conf={right_conf:.3f} mid={mid_count}")

    candidates: list[tuple[str, np.ndarray]] = []
    for label, img_pts, court_pts in (("left", left_img, left_court), ("right", right_img, right_court)):
        if len(img_pts) < 4:
            print(f"{label}: insufficient points")
            continue
        src = np.float32(img_pts)
        dst = np.float32(court_pts)
        homography, mask = cv2.findHomography(src, dst, cv2.RANSAC, 5.0)
        if homography is None:
            print(f"{label}: homography failed")
            continue
        err = compute_reprojection_error(src, dst, homography, mask)
        rim_score = calibrator._score_inverse_rim_projection(frame, label, homography)
        inv = np.linalg.inv(homography)
        if label == "left":
            baseline_point = np.float32([[[0.0, 7.62]]])
            ft_point = np.float32([[[FULL_COURT_KEYPOINTS[10][0], FULL_COURT_KEYPOINTS[10][1]]]])
            rim_point = np.float32([[[FULL_COURT_KEYPOINTS[6][0], FULL_COURT_KEYPOINTS[6][1]]]])
        else:
            baseline_point = np.float32([[[28.65, 7.62]]])
            ft_point = np.float32([[[FULL_COURT_KEYPOINTS[22][0], FULL_COURT_KEYPOINTS[22][1]]]])
            rim_point = np.float32([[[FULL_COURT_KEYPOINTS[26][0], FULL_COURT_KEYPOINTS[26][1]]]])
        base_img = cv2.perspectiveTransform(baseline_point, inv)[0, 0]
        ft_img = cv2.perspectiveTransform(ft_point, inv)[0, 0]
        rim_img = cv2.perspectiveTransform(rim_point, inv)[0, 0]
        depth_span = abs(float(ft_img[0]) - float(base_img[0]))
        rim_ratio = abs(float(rim_img[0]) - float(base_img[0])) / depth_span if depth_span > 1e-6 else float("inf")
        rim_desc = "none"
        if rim_score is not None:
            score, pos = rim_score
            rim_desc = f"score={score:.4f} img=({pos[0]:.1f},{pos[1]:.1f})"
        chain = f"base=({base_img[0]:.1f},{base_img[1]:.1f}) rim=({rim_img[0]:.1f},{rim_img[1]:.1f}) ft=({ft_img[0]:.1f},{ft_img[1]:.1f}) ratio={rim_ratio:.3f}"
        print(f"{label}: err={err:.4f} det={np.linalg.det(homography):.4f} {rim_desc} {chain}")
        candidates.append((label, homography))

    result = calibrator._pick_best_half(
        frame=frame,
        left_img=left_img,
        left_court=left_court,
        right_img=right_img,
        right_court=right_court,
        visible_count=len(prediction.visible_indexed_points),
        preferred_side=args.court_side,
    )
    selected = "unknown"
    for label, homography in candidates:
        if result.homography is not None and np.allclose(result.homography, homography):
            selected = label
            break
    print(f"selected={selected} success={result.success} message={result.message}")


if __name__ == "__main__":
    main()
