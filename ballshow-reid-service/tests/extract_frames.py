"""抽帧查看视频内容，保存几帧关键帧用于分析。"""
import cv2, os

TEST_DIR = r"D:\2026\A11\参考项目\测试材料"
OUT_DIR = r"D:\2026\A11\参考项目\测试材料\debug_frames"
os.makedirs(OUT_DIR, exist_ok=True)

for fname in ["投篮视频.mp4", "长投篮视频.mp4"]:
    cap = cv2.VideoCapture(os.path.join(TEST_DIR, fname))
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    # 抽5帧: 10%, 25%, 50%, 75%, 90%
    for pct in [0.1, 0.25, 0.5, 0.75, 0.9]:
        idx = int(total * pct)
        cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
        ret, frame = cap.read()
        if ret:
            prefix = fname.replace(".mp4", "")
            out_path = os.path.join(OUT_DIR, f"{prefix}_f{idx}.jpg")
            cv2.imwrite(out_path, frame)
            print(f"Saved {out_path} ({frame.shape})")
    cap.release()
