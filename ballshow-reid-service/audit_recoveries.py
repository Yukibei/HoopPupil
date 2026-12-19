"""ReID 恢复事件抽检工具。

从 Demo 运行结果中抽检恢复事件：
1. 抽 10 个样本
2. 保存恢复帧 + 原始注册帧的对比图
3. 输出人工判读表
"""
from __future__ import annotations

import cv2
import numpy as np
import sys
import os
from pathlib import Path

import torch
from PIL import Image

VIDEO = "../TransReID-master_clean/data/BallShow/game.mp4"
OUTPUT_DIR = "output/reid_audit"

# 先 import 本项目的模块（避免 TransReID 的 sys.path 污染）
from app.demo.detector import PlayerDetector
from app.demo.tracker import SimpleTracker
from app.demo.person_registry import PersonRegistry, ReIDEvent
from app.demo.pipeline import ReIDExtractor, crop_person


def main():
    Path(OUTPUT_DIR).mkdir(parents=True, exist_ok=True)

    # 重跑 pipeline 但只收集事件和关键帧
    detector = PlayerDetector()
    tracker = SimpleTracker(max_lost=30)
    registry = PersonRegistry(match_threshold=0.55)
    reid = ReIDExtractor(
        repo_root="../TransReID-master_clean",
        config_file="../TransReID-master_clean/configs/BallShow/vit_transreid_stride_web.yml",
        checkpoint="../TransReID-master_clean/logs/BallShow_vit_transreid_stride/transformer_160.pth",
    )

    cap = cv2.VideoCapture(VIDEO)
    fps = cap.get(cv2.CAP_PROP_FPS) or 28.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    # 记录每个 person 的首次出现帧和裁剪图
    person_first_crop: dict[int, np.ndarray] = {}
    person_first_frame: dict[int, int] = {}

    # 记录恢复事件的帧和裁剪图
    recovery_crops: list[dict] = []

    frame_idx = 0
    last_detections = []

    print(f"Scanning {total} frames...")

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        if frame_idx % 2 == 0:
            last_detections = detector.detect(frame)

        tracks = tracker.update(last_detections)
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        for t in tracks:
            if t.track_id not in registry.track_to_person:
                crop = crop_person(frame_rgb, t.x1, t.y1, t.x2, t.y2)
                if crop.size[0] > 10 and crop.size[1] > 10:
                    feat = reid.extract(crop)
                    pid, etype = registry.update(t.track_id, feat, frame_idx)

                    if etype == "new" and pid not in person_first_crop:
                        person_first_crop[pid] = np.array(crop)
                        person_first_frame[pid] = frame_idx

                    if etype == "recovered":
                        recovery_crops.append({
                            "frame_idx": frame_idx,
                            "track_id": t.track_id,
                            "person_id": pid,
                            "confidence": registry.events[-1].confidence,
                            "crop": np.array(crop),
                            "time_sec": frame_idx / fps,
                        })

        frame_idx += 1
        if frame_idx % 500 == 0:
            print(f"  {frame_idx}/{total}")

    cap.release()

    print(f"\nTotal recoveries: {len(recovery_crops)}")
    print(f"Total persons: {len(registry.persons)}")

    # 均匀抽 10 个样本
    if len(recovery_crops) <= 10:
        samples = recovery_crops
    else:
        indices = np.linspace(0, len(recovery_crops) - 1, 10, dtype=int)
        samples = [recovery_crops[i] for i in indices]

    # 生成对比图
    print(f"\nGenerating {len(samples)} audit samples...")

    for i, s in enumerate(samples):
        pid = s["person_id"]
        first_crop = person_first_crop.get(pid)
        recovery_crop = s["crop"]

        # 统一高度拼接
        h_target = 200
        imgs = []

        if first_crop is not None:
            scale = h_target / first_crop.shape[0]
            resized = cv2.resize(first_crop,
                                 (int(first_crop.shape[1] * scale), h_target))
            imgs.append(resized)

        scale = h_target / recovery_crop.shape[0]
        resized = cv2.resize(recovery_crop,
                             (int(recovery_crop.shape[1] * scale), h_target))
        imgs.append(resized)

        # 中间加分隔线
        sep = np.ones((h_target, 3, 3), dtype=np.uint8) * 128

        if len(imgs) == 2:
            combined = np.concatenate([imgs[0], sep, imgs[1]], axis=1)
        else:
            combined = imgs[0]

        # 加标注
        combined_bgr = cv2.cvtColor(combined, cv2.COLOR_RGB2BGR)
        cv2.putText(combined_bgr, f"FIRST (P{pid})", (5, 20),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
        if len(imgs) == 2:
            cv2.putText(combined_bgr,
                        f"RECOVERED (conf={s['confidence']:.3f})",
                        (imgs[0].shape[1] + 10, 20),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 255), 1)

        fname = f"audit_{i+1:02d}_P{pid}_f{s['frame_idx']}_conf{s['confidence']:.2f}.png"
        cv2.imwrite(str(Path(OUTPUT_DIR) / fname), combined_bgr)

        first_frame_str = person_first_frame.get(pid, "?")
        print(f"  [{i+1:2d}] P{pid:3d} | "
              f"first@f{first_frame_str} | "
              f"recovered@f{s['frame_idx']} (t={s['time_sec']:.1f}s) | "
              f"conf={s['confidence']:.3f} | "
              f"→ {fname}")

    print(f"\nAudit images saved to: {OUTPUT_DIR}/")
    print("\n=== 人工判读表 ===")
    print(f"{'#':>3} {'PersonID':>8} {'RecFrame':>8} {'Time':>6} "
          f"{'Conf':>6} {'判定':>6}")
    print("-" * 50)
    for i, s in enumerate(samples):
        print(f"{i+1:3d} P{s['person_id']:>6d} {s['frame_idx']:>8d} "
              f"{s['time_sec']:>5.1f}s {s['confidence']:>6.3f}   ____")


if __name__ == "__main__":
    main()
