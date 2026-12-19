"""
高光片段截取 + 10 事件抽检。

1. 截取 3 个高光片段（前后各扩 5 秒）
2. 重跑 pipeline 收集 10 个均匀抽样的恢复事件
3. 对每个事件保存小尺寸对比图（首次注册 vs 恢复时刻）
4. 输出人工判读表
"""
import cv2
import numpy as np
from pathlib import Path
from collections import defaultdict

from app.demo.detector import PlayerDetector
from app.demo.tracker import SimpleTracker
from app.demo.person_registry import PersonRegistry
from app.demo.pipeline import ReIDExtractor, crop_person

VIDEO = "../TransReID-master_clean/data/BallShow/game.mp4"
OUT = Path("output/highlights")

HIGHLIGHTS = [
    {"name": "highlight_1_P4_69s_gap", "center_sec": 94.5, "pad": 5},
    {"name": "highlight_2_P1_45s_gap", "center_sec": 69.3, "pad": 5},
    {"name": "highlight_3_P7_high_conf", "center_sec": 71.1, "pad": 5},
]


def clip_video(src: str, name: str, start: float, end: float, outdir: Path):
    cap = cv2.VideoCapture(src)
    fps = cap.get(cv2.CAP_PROP_FPS)
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    f_start = max(0, int(start * fps))
    f_end = int(end * fps)

    out_path = str(outdir / f"{name}.mp4")
    writer = cv2.VideoWriter(out_path, cv2.VideoWriter_fourcc(*"mp4v"),
                             fps, (w, h))
    cap.set(cv2.CAP_PROP_POS_FRAMES, f_start)
    for _ in range(f_end - f_start):
        ret, frame = cap.read()
        if not ret:
            break
        writer.write(frame)
    writer.release()
    cap.release()
    dur = (f_end - f_start) / fps
    print(f"  {name}: {start:.1f}s-{end:.1f}s ({dur:.1f}s) -> {out_path}")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    audit_dir = Path("output/audit_v2")
    audit_dir.mkdir(parents=True, exist_ok=True)

    # === 1. 截取高光片段（原始视频，不带标注）===
    print("=== 截取高光片段 ===")
    for h in HIGHLIGHTS:
        start = max(0, h["center_sec"] - h["pad"])
        end = h["center_sec"] + h["pad"]
        clip_video(VIDEO, h["name"], start, end, OUT)

    # === 2. 截取高光片段（带标注版本）===
    print("\n=== 截取带标注的高光片段 ===")
    # 从 v2 demo 视频截取
    DEMO_V2 = "output/demo_result_v2.mp4"
    for h in HIGHLIGHTS:
        start = max(0, h["center_sec"] - h["pad"])
        end = h["center_sec"] + h["pad"]
        clip_video(DEMO_V2, h["name"] + "_annotated", start, end, OUT)

    # === 3. 重跑 pipeline 做 10 事件抽检 ===
    print("\n=== 10 事件抽检 ===")
    detector = PlayerDetector()
    tracker = SimpleTracker(max_lost=30)
    registry = PersonRegistry(match_threshold=0.62)
    reid = ReIDExtractor(
        "../TransReID-master_clean",
        "../TransReID-master_clean/configs/BallShow/vit_transreid_stride_web.yml",
        "../TransReID-master_clean/logs/BallShow_vit_transreid_stride/transformer_160.pth",
    )

    cap = cv2.VideoCapture(VIDEO)
    fps = cap.get(cv2.CAP_PROP_FPS)
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    person_first_crop = {}
    person_first_frame = {}
    recovery_data = []

    fi = 0
    ld = []
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        if fi % 2 == 0:
            ld = detector.detect(frame)
        tracks = tracker.update(ld)
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        for t in tracks:
            if t.track_id not in registry.track_to_person:
                crop = crop_person(rgb, t.x1, t.y1, t.x2, t.y2)
                if crop.size[0] > 10 and crop.size[1] > 10:
                    feat = reid.extract(crop)
                    pid, etype = registry.update(t.track_id, feat, fi)
                    if etype == "new" and pid not in person_first_crop:
                        person_first_crop[pid] = np.array(crop)
                        person_first_frame[pid] = fi
                    if etype == "recovered":
                        recovery_data.append({
                            "frame": fi,
                            "sec": fi / fps,
                            "pid": pid,
                            "conf": registry.events[-1].confidence,
                            "crop": np.array(crop),
                        })
        fi += 1
        if fi % 1000 == 0:
            print(f"  {fi}/{total}")
    cap.release()

    # 均匀抽 10 个
    if len(recovery_data) <= 10:
        samples = recovery_data
    else:
        idx = np.linspace(0, len(recovery_data) - 1, 10, dtype=int)
        samples = [recovery_data[i] for i in idx]

    # 生成小尺寸对比图
    print(f"\n生成 {len(samples)} 张对比图...")
    for i, s in enumerate(samples):
        pid = s["pid"]
        h_target = 128
        imgs = []

        first = person_first_crop.get(pid)
        if first is not None:
            sc = h_target / first.shape[0]
            imgs.append(cv2.resize(first, (max(1, int(first.shape[1]*sc)), h_target)))

        rc = s["crop"]
        sc = h_target / rc.shape[0]
        imgs.append(cv2.resize(rc, (max(1, int(rc.shape[1]*sc)), h_target)))

        sep = np.ones((h_target, 2, 3), dtype=np.uint8) * 200
        if len(imgs) == 2:
            combined = np.concatenate([imgs[0], sep, imgs[1]], axis=1)
        else:
            combined = imgs[0]

        combined_bgr = cv2.cvtColor(combined, cv2.COLOR_RGB2BGR)
        cv2.putText(combined_bgr, f"FIRST P{pid}", (2, 12),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.35, (0, 200, 0), 1)
        if len(imgs) == 2:
            cv2.putText(combined_bgr, f"RECOVER conf={s['conf']:.2f}",
                        (imgs[0].shape[1] + 4, 12),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.35, (0, 0, 200), 1)

        fname = f"audit_{i+1:02d}_P{pid}_f{s['frame']}.png"
        cv2.imwrite(str(audit_dir / fname), combined_bgr)

    # 输出判读表
    print(f"\n{'='*55}")
    print(f"人工判读表 (v2, threshold=0.62)")
    print(f"{'='*55}")
    print(f"{'#':>3} {'PID':>5} {'Frame':>7} {'Time':>6} {'Conf':>6}  判定")
    print(f"{'-'*55}")
    for i, s in enumerate(samples):
        print(f"{i+1:3d} P{s['pid']:>4d} {s['frame']:>7d} "
              f"{s['sec']:>5.1f}s {s['conf']:>6.3f}  ____")

    print(f"\n对比图: {audit_dir}/")
    print(f"高光片段: {OUT}/")
    print(f"\n完成。请人工核查对比图后填写判定列。")


if __name__ == "__main__":
    main()
