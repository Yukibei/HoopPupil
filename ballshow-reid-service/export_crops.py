"""
Step 1: 从视频中导出全部 YOLO 检测框裁剪图，供人工标注 player / non-player。

输出目录结构：
  output/classifier_dataset/
    unlabeled/          ← 全部裁剪图，等待人工分拣
    player/             ← 人工拖入：球员
    non_player/         ← 人工拖入：非球员（观众/裁判/摄影师/局部肢体等）

命名格式: {video}_{frame}_{box}.jpg
"""
import cv2
import numpy as np
from pathlib import Path
from ultralytics import YOLO

VIDEOS = [
    ("demo1", "../TransReID-master_clean/data/BallShow/game.mp4"),
    ("demo1_sample", "output/样例demo1.mp4"),
    ("demo2_sample", "output/样例demo2.mp4"),
]

OUT_ROOT = Path("output/classifier_dataset")
OUT_UNLABELED = OUT_ROOT / "unlabeled"
OUT_PLAYER = OUT_ROOT / "player"
OUT_NON_PLAYER = OUT_ROOT / "non_player"

# 每 N 帧抽一帧检测（不需要每帧都导，太多重复）
SAMPLE_INTERVAL = 5
CONF_THRESHOLD = 0.4  # 稍低一些，确保边界样本也被导出
MIN_CROP_SIZE = 20


def main():
    for d in [OUT_UNLABELED, OUT_PLAYER, OUT_NON_PLAYER]:
        d.mkdir(parents=True, exist_ok=True)

    model = YOLO("yolov8n.pt")
    total_crops = 0

    for video_tag, video_path in VIDEOS:
        if not Path(video_path).exists():
            print(f"SKIP: {video_path} not found")
            continue

        cap = cv2.VideoCapture(video_path)
        fps = cap.get(cv2.CAP_PROP_FPS)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

        print(f"\n--- {video_tag}: {video_path} ---")
        print(f"    {w}x{h} @ {fps:.1f}fps, {total_frames} frames")
        print(f"    Sampling every {SAMPLE_INTERVAL} frames")

        fi = 0
        video_crops = 0

        while True:
            ret, frame = cap.read()
            if not ret:
                break

            if fi % SAMPLE_INTERVAL == 0:
                results = model(frame, verbose=False,
                                classes=[0], conf=CONF_THRESHOLD)
                for bi, box in enumerate(results[0].boxes):
                    x1, y1, x2, y2 = box.xyxy[0].cpu().numpy().astype(int)
                    x1 = max(0, x1)
                    y1 = max(0, y1)
                    x2 = min(w, x2)
                    y2 = min(h, y2)

                    crop_w = x2 - x1
                    crop_h = y2 - y1
                    if crop_w < MIN_CROP_SIZE or crop_h < MIN_CROP_SIZE:
                        continue

                    crop = frame[y1:y2, x1:x2]
                    fname = f"{video_tag}_f{fi:05d}_b{bi:02d}.jpg"
                    cv2.imwrite(str(OUT_UNLABELED / fname), crop)
                    video_crops += 1

            fi += 1

        cap.release()
        total_crops += video_crops
        print(f"    Exported: {video_crops} crops")

    print(f"\n{'='*50}")
    print(f"Total crops: {total_crops}")
    print(f"Output: {OUT_UNLABELED}/")
    print(f"\n下一步：人工将图片拖到 player/ 或 non_player/ 目录")
    print(f"  {OUT_PLAYER}/    ← 球员")
    print(f"  {OUT_NON_PLAYER}/  ← 非球员")


if __name__ == "__main__":
    main()
