"""
快速扫描 game.mp4，确认是否有 ReID 救场候选片段。

检查逻辑:
- 每秒抽 1 帧做 YOLO person 检测
- 记录每帧检测人数
- 找到"人数突降→恢复"的片段 = 有人出画/被遮挡后重新出现
"""
import cv2
import numpy as np
from ultralytics import YOLO

VIDEO = "../TransReID-master_clean/data/BallShow/game.mp4"

model = YOLO("yolov8n.pt")
cap = cv2.VideoCapture(VIDEO)
fps = cap.get(cv2.CAP_PROP_FPS)
total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

sample_interval = int(fps)  # ~1 frame per second
frame_idx = 0
results_log = []

print(f"Video: {fps}fps, {total} frames, sampling every {sample_interval} frames")
print(f"{'sec':>5} {'persons':>8} {'note':>20}")
print("-" * 40)

while True:
    ret, frame = cap.read()
    if not ret:
        break
    if frame_idx % sample_interval == 0:
        res = model(frame, verbose=False, classes=[0], conf=0.5)
        n_persons = len(res[0].boxes)
        sec = frame_idx / fps
        results_log.append((sec, n_persons, frame_idx))

        note = ""
        if len(results_log) >= 2:
            prev = results_log[-2][1]
            if n_persons < prev - 2:
                note = "*** DROP"
            elif n_persons > prev + 2 and prev <= 3:
                note = "*** RECOVER"
        print(f"{sec:5.1f} {n_persons:8d} {note:>20}")
    frame_idx += 1

cap.release()

# Summary
counts = [r[1] for r in results_log]
print(f"\n--- Summary ---")
print(f"Samples: {len(results_log)}")
print(f"Person count: min={min(counts)}, max={max(counts)}, avg={np.mean(counts):.1f}")

drops = []
for i in range(1, len(results_log)):
    prev_n = results_log[i-1][1]
    curr_n = results_log[i][1]
    if curr_n < prev_n - 2:
        drops.append((results_log[i][0], prev_n, curr_n))

print(f"Significant drops (>2 person decrease): {len(drops)}")
for sec, prev, curr in drops[:10]:
    print(f"  t={sec:.1f}s: {prev}->{curr} persons")
