"""Verify court calibration fix: semantic keypoint mapping → player positions."""
import sys
import cv2
import numpy as np

sys.path.insert(0, ".")

from app.court.calibrator import CourtCalibrator
from app.court.support.court_keypoints import FULL_COURT_KEYPOINTS, KEYPOINT_LABELS


def verify_calibration(video_path: str, frame_idx: int = 100):
    cap = cv2.VideoCapture(video_path)
    cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
    ok, frame = cap.read()
    cap.release()
    if not ok:
        print(f"Failed to read frame {frame_idx}")
        return

    h, w = frame.shape[:2]
    print(f"Frame: {w}x{h}, frame_idx={frame_idx}")

    # Calibrate
    cal = CourtCalibrator()
    result = cal.calibrate_auto(frame)
    print(f"\nCalibration: success={result.success}, source={result.source}")
    print(f"  visible_keypoints={result.visible_keypoint_count}")
    print(f"  inlier_ratio={result.inlier_ratio:.3f}")
    print(f"  reprojection_error={result.reprojection_error}")
    print(f"  message={result.message}")

    if not result.success:
        print("\nCalibration failed, cannot verify mapping.")
        return

    # Show keypoint detections with semantic labels
    detector = cal._keypoint_detector
    prediction = detector.predict(frame)
    if prediction:
        indexed = prediction.visible_indexed_points
        print(f"\nVisible keypoints ({len(indexed)}):")
        for kp_id, img_x, img_y in indexed:
            court_pt = FULL_COURT_KEYPOINTS[kp_id]
            label = KEYPOINT_LABELS[kp_id]
            print(f"  KP{kp_id:02d} ({label:15s}): img=({img_x:.0f},{img_y:.0f}) -> court=({court_pt[0]:.2f},{court_pt[1]:.2f})m")

    # Test mapping player positions (simulate foot positions across the frame)
    print(f"\n--- Player foot position mapping test ---")
    test_positions = [
        ("center-bottom", w / 2, h * 0.85),
        ("left-bottom",   w * 0.25, h * 0.90),
        ("right-bottom",  w * 0.75, h * 0.90),
        ("center-mid",    w / 2, h * 0.5),
        ("left-top",      w * 0.25, h * 0.2),
        ("right-top",     w * 0.75, h * 0.2),
    ]

    all_valid = True
    for name, px, py in test_positions:
        cx, cy = cal.transform_point(px, py)
        in_bounds = (0 <= cx <= 28.65) and (0 <= cy <= 15.24)
        status = "OK" if in_bounds else "OUT-OF-BOUNDS"
        if not in_bounds:
            all_valid = False
        print(f"  {name:15s}: img=({px:.0f},{py:.0f}) -> court=({cx:7.2f},{cy:6.2f})m  [{status}]")

    print(f"\n{'ALL POSITIONS VALID' if all_valid else 'SOME POSITIONS OUT OF BOUNDS'}")

    # Visual output: draw court coordinates on frame
    vis = frame.copy()
    if prediction:
        for kp_id, img_x, img_y in prediction.visible_indexed_points:
            cv2.circle(vis, (int(img_x), int(img_y)), 6, (0, 255, 0), -1)
            cv2.putText(vis, f"KP{kp_id}", (int(img_x) + 8, int(img_y) - 3),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 0), 1, cv2.LINE_AA)

    for name, px, py in test_positions:
        cx, cy = cal.transform_point(px, py)
        in_bounds = (0 <= cx <= 28.65) and (0 <= cy <= 15.24)
        color = (0, 255, 0) if in_bounds else (0, 0, 255)
        cv2.circle(vis, (int(px), int(py)), 5, color, -1)
        label = f"({cx:.1f},{cy:.1f})"
        cv2.putText(vis, label, (int(px) + 5, int(py) - 5),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.35, color, 1, cv2.LINE_AA)

    cv2.imwrite("output/verify_calibration.png", vis)
    print(f"\nSaved: output/verify_calibration.png")


if __name__ == "__main__":
    import os
    os.chdir("../ballshow-reid-service")
    os.makedirs("output", exist_ok=True)

    video = "output/素材视频/简单/简单2.mp4"
    verify_calibration(video, frame_idx=100)
