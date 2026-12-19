"""
ReID 恢复事件质量分析（轻量版）。

不生成大图，直接输出：
1. 每个 person 的注册次数和恢复次数统计
2. 恢复置信度分布
3. 高频恢复 person 分析（可能是误匹配）
4. 推荐高光片段时间点
"""
import cv2
import numpy as np
import sys
import os
from collections import Counter, defaultdict

from app.demo.detector import PlayerDetector
from app.demo.tracker import SimpleTracker
from app.demo.person_registry import PersonRegistry
from app.demo.pipeline import ReIDExtractor, crop_person

VIDEO = "../TransReID-master_clean/data/BallShow/game.mp4"


def main():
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

    # 收集统计
    person_new_count = Counter()       # person 首次注册
    person_recover_count = Counter()   # person 被恢复次数
    recover_confs = []                 # 恢复置信度列表
    recover_timeline = []              # (sec, person_id, conf, track_id)
    active_tracks_history = []         # 每秒活跃 track 数

    frame_idx = 0
    last_dets = []

    print(f"Scanning {total} frames...")

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        if frame_idx % 2 == 0:
            last_dets = detector.detect(frame)
        tracks = tracker.update(last_dets)

        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        for t in tracks:
            if t.track_id not in registry.track_to_person:
                crop = crop_person(frame_rgb, t.x1, t.y1, t.x2, t.y2)
                if crop.size[0] > 10 and crop.size[1] > 10:
                    feat = reid.extract(crop)
                    pid, etype = registry.update(t.track_id, feat, frame_idx)
                    if etype == "new":
                        person_new_count[pid] += 1
                    elif etype == "recovered":
                        person_recover_count[pid] += 1
                        conf = registry.events[-1].confidence
                        recover_confs.append(conf)
                        recover_timeline.append(
                            (frame_idx / fps, pid, conf, t.track_id))

        if frame_idx % int(fps) == 0:
            active_tracks_history.append(
                (frame_idx / fps, len(tracks)))

        frame_idx += 1
        if frame_idx % 1000 == 0:
            print(f"  {frame_idx}/{total}")

    cap.release()

    # === 分析输出 ===
    print(f"\n{'='*60}")
    print(f"ReID 恢复事件质量分析")
    print(f"{'='*60}")

    print(f"\n--- 基本统计 ---")
    print(f"总 person 数: {len(registry.persons)}")
    print(f"总恢复事件: {len(recover_confs)}")
    print(f"恢复置信度: min={min(recover_confs):.3f} "
          f"max={max(recover_confs):.3f} "
          f"mean={np.mean(recover_confs):.3f} "
          f"median={np.median(recover_confs):.3f}")

    print(f"\n--- 置信度分布 ---")
    bins = [(0.5, 0.6), (0.6, 0.7), (0.7, 0.8), (0.8, 0.9), (0.9, 1.0)]
    for lo, hi in bins:
        n = sum(1 for c in recover_confs if lo <= c < hi)
        pct = n / len(recover_confs) * 100
        bar = '#' * int(pct / 2)
        print(f"  [{lo:.1f}, {hi:.1f}): {n:4d} ({pct:5.1f}%) {bar}")

    print(f"\n--- 高频恢复 Person (可能误匹配) ---")
    print(f"{'PID':>5} {'恢复次数':>8} {'风险':>6}")
    for pid, cnt in person_recover_count.most_common(10):
        risk = "HIGH" if cnt > 15 else ("MED" if cnt > 8 else "LOW")
        print(f"P{pid:>4d} {cnt:>8d} {risk:>6}")

    print(f"\n--- 低频 Person (只出现 1 次就没了) ---")
    lonely = [pid for pid in registry.persons
              if person_recover_count[pid] == 0]
    print(f"从未被恢复的 person 数: {len(lonely)} / {len(registry.persons)}")
    print(f"这些很可能是: 观众/裁判/偶然检测框 → 真实球员应该有多次恢复")

    # 推荐高光片段
    print(f"\n--- 推荐高光片段 (高置信度恢复 + 时间间隔长) ---")

    # 按 person 分组，找"消失最久后恢复"的事件
    person_events = defaultdict(list)
    for sec, pid, conf, tid in recover_timeline:
        person_events[pid].append((sec, conf, tid))

    highlights = []
    for pid, evts in person_events.items():
        for i in range(1, len(evts)):
            gap = evts[i][0] - evts[i-1][0]
            conf = evts[i][1]
            if gap > 5 and conf > 0.65:
                highlights.append((gap, conf, evts[i][0], pid))

    highlights.sort(key=lambda x: (-x[0], -x[1]))
    print(f"{'排名':>4} {'时间':>6} {'PID':>5} {'消失时长':>8} {'置信度':>6} {'推荐度':>6}")
    for rank, (gap, conf, sec, pid) in enumerate(highlights[:10], 1):
        score = gap * conf
        stars = "***" if score > 30 else ("**" if score > 15 else "*")
        print(f"{rank:4d} {sec:5.1f}s P{pid:>4d} {gap:7.1f}s {conf:6.3f} {stars}")


if __name__ == "__main__":
    main()
