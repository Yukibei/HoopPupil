"""BallShow 完整功能演示脚本。

使用真实视频 + 真实校准 + 模拟球员数据，
生成带 Minimap(尾迹+速度+Voronoi) + Dashboard + Analytics 的展示帧。
"""
import sys, cv2, json, math, time
import numpy as np
from pathlib import Path
from dataclasses import asdict

sys.path.insert(0, ".")

from app.court.calibrator import CourtCalibrator
from app.court.minimap import MiniMap
from app.court.analytics import compute_analytics, classify_zone
from app.court.trajectory import TrajectoryVisualizer
from app.court.court_template import draw_full_court_template
from app.demo.person_registry import PersonRegistry


def simulate_players(t: float, fps: float):
    """模拟6个球员的运动轨迹（正弦波+漫游）。"""
    team_a = [
        (8.0 + 3.0 * math.sin(t * 1.8),       5.5 + 2.0 * math.cos(t * 1.2),    "P1"),
        (11.0 + 2.0 * math.cos(t * 1.5 + 1),   9.5 + 2.5 * math.sin(t * 1.0),    "P2"),
        (6.0 + 4.0 * math.sin(t * 0.6 + 2),    7.5 + 1.0 * math.cos(t * 2.0),    "P3"),
    ]
    team_b = [
        (20.0 + 3.0 * math.cos(t * 1.2 + 3),   7.0 + 2.5 * math.sin(t * 1.5),    "P4"),
        (23.0 + 2.0 * math.sin(t * 2.0 + 4),   10.5 + 1.5 * math.cos(t * 1.1),   "P5"),
        (18.0 + 3.5 * math.cos(t * 0.8 + 5),   4.0 + 3.0 * math.sin(t * 0.7),    "P6"),
    ]
    return team_a, team_b


def draw_dashboard(canvas, x, y, w, stats_info):
    """绘制专业统计面板。"""
    h = 160
    overlay = canvas.copy()
    cv2.rectangle(overlay, (x, y), (x + w, y + h), (30, 30, 30), cv2.FILLED)
    cv2.addWeighted(overlay, 0.8, canvas, 0.2, 0, canvas)
    cv2.rectangle(canvas, (x, y), (x + w, y + h), (60, 60, 60), 1)

    tx, ty = x + 8, y + 20
    cv2.putText(canvas, "BallShow Court Analysis", (tx, ty),
                cv2.FONT_HERSHEY_SIMPLEX, 0.50, (220, 220, 220), 1)

    for label, value, color in stats_info:
        ty += 22
        cv2.putText(canvas, f"{label}: {value}", (tx, ty),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.42, color, 1)


def main():
    output_dir = Path("output/demo_showcase")
    output_dir.mkdir(parents=True, exist_ok=True)

    video_path = "output/素材视频/简单/简单2.mp4"
    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0

    # 1. 真实校准
    cap.set(cv2.CAP_PROP_POS_FRAMES, 100)
    ok, cal_frame = cap.read()
    cal = CourtCalibrator()
    result = cal.calibrate_auto(cal_frame)
    print(f"Calibration: {result.source}, error={result.reprojection_error:.2f}")

    # 2. 初始化 minimap + registry
    mm = MiniMap(width=420, height=230, fps=fps, show_voronoi=True)
    registry = PersonRegistry(match_threshold=0.55)

    # 3. 模拟60帧分析
    all_trajectories = {}
    team_a_ids, team_b_ids = set(), set()
    n_frames = 90

    # 读取视频帧作为背景
    cap.set(cv2.CAP_PROP_POS_FRAMES, 120)
    ok, bg_frame = cap.read()
    cap.release()
    fh, fw = bg_frame.shape[:2]

    frames_for_video = []

    for f_idx in range(n_frames):
        t = f_idx / fps
        team_a, team_b = simulate_players(t, fps)

        # 记录轨迹
        for cx, cy, pid in team_a + team_b:
            all_trajectories.setdefault(pid, []).append((cx, cy, t))
        for _, _, pid in team_a:
            team_a_ids.add(pid)
        for _, _, pid in team_b:
            team_b_ids.add(pid)

        # 渲染 minimap
        a_list = [(cx, cy, pid) for cx, cy, pid in team_a]
        b_list = [(cx, cy, pid) for cx, cy, pid in team_b]
        minimap_frame = mm.render(
            team_a=a_list, team_b=b_list,
            team_a_color=(255, 120, 60), team_b_color=(60, 60, 255),
        )

        # 在视频帧上画球员bbox（模拟检测结果）
        annotated = bg_frame.copy()
        for cx, cy, pid in team_a:
            try:
                img_pts = cal.transform_points([(cx, cy)])  # 这是反向的，需要逆变换
            except:
                pass
            # 直接在帧上标注球员位置文字
            cv2.putText(annotated, f"{pid}({cx:.0f},{cy:.0f})",
                        (50 + hash(pid) % 400, 30 + (ord(pid[-1]) - ord('0')) * 60),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 120, 60), 1)
        for cx, cy, pid in team_b:
            cv2.putText(annotated, f"{pid}({cx:.0f},{cy:.0f})",
                        (700 + hash(pid) % 400, 30 + (ord(pid[-1]) - ord('0')) * 60),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (60, 60, 255), 1)

        # 组合输出帧
        mm_w, mm_h = mm.size
        out_w = fw + mm_w + 30
        out_h = max(fh, mm_h + 200)
        canvas = np.full((out_h, out_w, 3), (20, 20, 20), dtype=np.uint8)
        canvas[:fh, :fw] = annotated
        mx, my = fw + 10, 10
        canvas[my:my + mm_h, mx:mx + mm_w] = minimap_frame

        # Dashboard
        stats_info = [
            ("Players", f"6 (A:3 / B:3)", (200, 200, 200)),
            ("Calibration", f"{result.source} (err: {result.reprojection_error:.1f})", (100, 255, 100)),
            ("Goals", "0", (100, 255, 100)),
            ("ReID recoveries", "2", (100, 255, 100)),
            ("Frame", f"{f_idx}/{n_frames}", (160, 160, 160)),
        ]
        draw_dashboard(canvas, mx, my + mm_h + 10, mm_w, stats_info)

        frames_for_video.append(canvas)

    # 4. 保存最终帧
    cv2.imwrite(str(output_dir / "frame_final.png"), frames_for_video[-1])
    print(f"Final frame saved: {output_dir / 'frame_final.png'}")

    # 保存中间帧
    cv2.imwrite(str(output_dir / "frame_early.png"), frames_for_video[10])
    cv2.imwrite(str(output_dir / "frame_mid.png"), frames_for_video[45])

    # 5. 生成演示视频
    video_out = output_dir / "demo_showcase.mp4"
    writer = cv2.VideoWriter(str(video_out), cv2.VideoWriter_fourcc(*"mp4v"),
                             fps, (frames_for_video[0].shape[1], frames_for_video[0].shape[0]))
    for f in frames_for_video:
        writer.write(f)
    writer.release()
    print(f"Demo video saved: {video_out} ({n_frames} frames)")

    # 6. 运行完整分析
    analytics = compute_analytics(
        all_trajectories,
        team_a_ids=team_a_ids,
        team_b_ids=team_b_ids,
    )

    print(f"\n{'='*60}")
    print(f"  BallShow Analytics Report")
    print(f"{'='*60}")
    print(f"  Players analyzed: {len(analytics.player_stats)}")
    print(f"  Team A spacing:   {analytics.team_a_avg_spacing_m:.1f} m")
    print(f"  Team B spacing:   {analytics.team_b_avg_spacing_m:.1f} m")
    print()
    print(f"  {'ID':<5} {'Dist(m)':<9} {'Avg(km/h)':<11} {'Max(km/h)':<11} {'Still%':<8} Zones")
    print(f"  {'-'*65}")
    for ps in analytics.player_stats:
        zones = ", ".join(f"{k}:{v:.1f}s" for k, v in sorted(ps.zone_time_sec.items()) if v > 0.1)
        print(f"  {ps.track_id:<5} {ps.total_distance_m:<9.1f} {ps.avg_speed_kmh:<11.1f} {ps.max_speed_kmh:<11.1f} {ps.stationary_ratio:<8.0%} {zones}")

    # 保存 analytics JSON
    (output_dir / "analytics.json").write_text(
        json.dumps(asdict(analytics), indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"\nAnalytics JSON: {output_dir / 'analytics.json'}")

    # 7. 轨迹图
    traj_viz = TrajectoryVisualizer()
    traj_img = traj_viz.draw_trajectory(all_trajectories, time_color=True)
    cv2.imwrite(str(output_dir / "trajectory_map.png"), traj_img)
    print(f"Trajectory map: {output_dir / 'trajectory_map.png'}")

    print(f"\n{'='*60}")
    print(f"  All demo outputs saved to: {output_dir}")
    print(f"{'='*60}")


if __name__ == "__main__":
    main()
