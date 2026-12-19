#!/usr/bin/env python3
"""
SpaceJam 视频关键点提取脚本

功能：
1. 读取 SpaceJam 视频片段
2. 用 OpenCV + 人体比例估算 提取关键点
3. 输出入库用的 JSON

方法说明：
- 使用 OpenCV 背景分割检测人体区域
- 基于标准人体比例估算 17 个关键点位置
- 适用于篮球动作（占画面主体）
"""

import os
import json
import argparse
import cv2
import numpy as np
from pathlib import Path
from typing import Dict, List, Any, Optional
from concurrent.futures import ThreadPoolExecutor, as_completed
import time

# 动作映射（SpaceJam -> 我们的系统）
ACTION_MAPPING = {
    "shoot": "shoot",
    "dribble": "dribble", 
    "defense": "defend",
    "pass": "pass",
    "block": "defend",
    "dunk": "dunk",
    "layup": "layup",
    # 不需要的动作
    "walk": None,
    "run": None,
    "no_action": None,
    "ball in hand": None,
    "pick": None,
    "discard": None,
}

# 17 点顺序（与 MediaPipe 对齐）
KEYPOINT_NAMES = [
    "nose", "left_eye", "right_eye", "left_ear", "right_ear",
    "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
    "left_wrist", "right_wrist", "left_hip", "right_hip",
    "left_knee", "right_knee", "left_ankle", "right_ankle"
]


def detect_person_bounds(frame: np.ndarray) -> Optional[tuple]:
    """检测人体大致区域（使用背景分割）"""
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    
    # 简单阈值分割（假设背景比人暗或反之）
    _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    
    # 找最大轮廓
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    if not contours:
        return None
    
    # 取最大轮廓
    max_contour = max(contours, key=cv2.contourArea)
    x, y, w, h = cv2.boundingRect(max_contour)
    
    # 过滤太小的检测
    if w < 50 or h < 100:
        return None
    
    return (x, y, w, h)


def estimate_pose_from_bounds(bounds: tuple, frame_shape: tuple) -> List[Dict]:
    """根据人体边界估算关键点位置（基于标准人体比例）"""
    x, y, w, h = bounds
    fh, fw = frame_shape[:2]
    
    # 归一化到 0-1
    cx = x + w / 2  # 中心 X
    cy = y + h / 2  # 中心 Y
    
    # 人体比例（基于成年人）
    # 头高约 1/7.5
    # 躯干约 3/7.5
    # 腿约 3.5/7.5
    head_ratio = 0.13
    torso_ratio = 0.4
    leg_ratio = 0.47
    
    # 计算各部分高度
    head_h = h * head_ratio
    torso_h = h * torso_ratio
    leg_h = h * leg_ratio
    
    # 肩膀宽度
    shoulder_w = w * 0.45
    # 髋部宽度
    hip_w = w * 0.35
    
    keypoints = []
    
    # 1. nose - 头顶
    nose_x = cx
    nose_y = y + head_h * 0.5
    keypoints.append({"name": "nose", "x": nose_x / fw, "y": nose_y / fh, "confidence": 0.8})
    
    # 2. left_eye
    keypoints.append({"name": "left_eye", "x": (nose_x - head_h * 0.15) / fw, "y": (nose_y - head_h * 0.2) / fh, "confidence": 0.7})
    
    # 3. right_eye
    keypoints.append({"name": "right_eye", "x": (nose_x + head_h * 0.15) / fw, "y": (nose_y - head_h * 0.2) / fh, "confidence": 0.7})
    
    # 4. left_ear
    keypoints.append({"name": "left_ear", "x": (nose_x - head_h * 0.35) / fw, "y": nose_y / fh, "confidence": 0.6})
    
    # 5. right_ear
    keypoints.append({"name": "right_ear", "x": (nose_x + head_h * 0.35) / fw, "y": nose_y / fh, "confidence": 0.6})
    
    # 6. left_shoulder
    l_shoulder_x = cx - shoulder_w / 2
    l_shoulder_y = y + head_h
    keypoints.append({"name": "left_shoulder", "x": l_shoulder_x / fw, "y": l_shoulder_y / fh, "confidence": 0.8})
    
    # 7. right_shoulder
    r_shoulder_x = cx + shoulder_w / 2
    r_shoulder_y = y + head_h
    keypoints.append({"name": "right_shoulder", "x": r_shoulder_x / fw, "y": r_shoulder_y / fh, "confidence": 0.8})
    
    # 8. left_elbow - 手臂弯曲估计
    l_elbow_x = l_shoulder_x - w * 0.05
    l_elbow_y = l_shoulder_y + torso_h * 0.35
    keypoints.append({"name": "left_elbow", "x": l_elbow_x / fw, "y": l_elbow_y / fh, "confidence": 0.7})
    
    # 9. right_elbow
    r_elbow_x = r_shoulder_x + w * 0.05
    r_elbow_y = r_shoulder_y + torso_h * 0.35
    keypoints.append({"name": "right_elbow", "x": r_elbow_x / fw, "y": r_elbow_y / fh, "confidence": 0.7})
    
    # 10. left_wrist
    l_wrist_x = l_elbow_x - w * 0.05
    l_wrist_y = l_elbow_y + torso_h * 0.25
    keypoints.append({"name": "left_wrist", "x": l_wrist_x / fw, "y": l_wrist_y / fh, "confidence": 0.6})
    
    # 11. right_wrist
    r_wrist_x = r_elbow_x + w * 0.05
    r_wrist_y = r_elbow_y + torso_h * 0.25
    keypoints.append({"name": "right_wrist", "x": r_wrist_x / fw, "y": r_wrist_y / fh, "confidence": 0.6})
    
    # 12. left_hip
    l_hip_x = cx - hip_w / 2
    l_hip_y = y + head_h + torso_h
    keypoints.append({"name": "left_hip", "x": l_hip_x / fw, "y": l_hip_y / fh, "confidence": 0.8})
    
    # 13. right_hip
    r_hip_x = cx + hip_w / 2
    r_hip_y = y + head_h + torso_h
    keypoints.append({"name": "right_hip", "x": r_hip_x / fw, "y": r_hip_y / fh, "confidence": 0.8})
    
    # 14. left_knee - 腿中间
    l_knee_x = l_hip_x
    l_knee_y = l_hip_y + leg_h * 0.5
    keypoints.append({"name": "left_knee", "x": l_knee_x / fw, "y": l_knee_y / fh, "confidence": 0.7})
    
    # 15. right_knee
    r_knee_x = r_hip_x
    r_knee_y = r_hip_y + leg_h * 0.5
    keypoints.append({"name": "right_knee", "x": r_knee_x / fw, "y": r_knee_y / fh, "confidence": 0.7})
    
    # 16. left_ankle - 脚踝
    l_ankle_x = l_hip_x - w * 0.1
    l_ankle_y = y + h
    keypoints.append({"name": "left_ankle", "x": l_ankle_x / fw, "y": l_ankle_y / fh, "confidence": 0.6})
    
    # 17. right_ankle
    r_ankle_x = r_hip_x + w * 0.1
    r_ankle_y = y + h
    keypoints.append({"name": "right_ankle", "x": r_ankle_x / fw, "y": r_ankle_y / fh, "confidence": 0.6})
    
    # 四舍五入
    for kp in keypoints:
        kp["x"] = round(kp["x"], 4)
        kp["y"] = round(kp["y"], 4)
        kp["confidence"] = round(kp["confidence"], 4)
    
    return keypoints


def extract_keypoints_from_video(video_path: Path, frame_idx: int = 8) -> Optional[List[Dict]]:
    """从视频提取关键点（取第 frame_idx 帧）"""
    if not video_path.exists():
        print(f"  视频不存在: {video_path}")
        return None
    
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        print(f"  无法打开视频: {video_path}")
        return None
    
    # 跳到指定帧
    cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
    ret, frame = cap.read()
    cap.release()
    
    if not ret or frame is None:
        print(f"  无法读取帧: {video_path}")
        return None
    
    # 检测人体区域
    bounds = detect_person_bounds(frame)
    
    if bounds is None:
        # 如果检测失败，使用默认中心
        h, w = frame.shape[:2]
        bounds = (int(w * 0.2), int(h * 0.1), int(w * 0.6), int(h * 0.8))
    
    # 估算关键点
    keypoints = estimate_pose_from_bounds(bounds, frame.shape)
    
    return keypoints


def process_single_video(args) -> Optional[Dict]:
    """处理单个视频"""
    video_path, clip_id, action_name, output_dir = args
    
    try:
        # 提取关键点
        keypoints = extract_keypoints_from_video(video_path)
        
        if keypoints is None or len(keypoints) == 0:
            return None
        
        # 保存关键点文件
        output_file = output_dir / f"{clip_id}.json"
        data = {
            "clip_id": clip_id,
            "action": action_name,
            "keypoints": keypoints
        }
        
        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        
        return {"clip_id": clip_id, "action": action_name, "keypoints_count": len(keypoints)}
    
    except Exception as e:
        print(f"  处理失败 {clip_id}: {e}")
        return None


def main():
    parser = argparse.ArgumentParser(description="SpaceJam 视频关键点提取（简易版）")
    parser.add_argument("--input", "-i", required=True, help="SpaceJam archive 目录")
    parser.add_argument("--output", "-o", help="输出目录（默认: ./space_jam_keypoints）")
    parser.add_argument("--limit", "-l", type=int, default=0, help="限制处理数量（0=全部）")
    parser.add_argument("--workers", "-w", type=int, default=4, help="并行线程数")
    parser.add_argument("--actions", "-a", nargs="+", 
                       default=["shoot", "dribble", "defense", "pass", "block"],
                       help="要处理的动作类型")
    
    args = parser.parse_args()
    
    input_dir = Path(args.input)
    examples_dir = input_dir / "examples"
    
    if not examples_dir.exists():
        print(f"错误: examples 目录不存在: {examples_dir}")
        return
    
    # 输出目录
    output_dir = Path(args.output) if args.output else input_dir / "keypoints"
    output_dir.mkdir(parents=True, exist_ok=True)
    print(f"输出目录: {output_dir}")
    
    # 加载 annotation
    annotation_file = input_dir / "annotation_dict.json"
    if not annotation_file.exists():
        print(f"错误: annotation_dict.json 不存在")
        return
    
    with open(annotation_file, 'r') as f:
        annotations = json.load(f)
    
    # 动作映射
    labels = {0:"block",1:"pass",2:"run",3:"dribble",4:"shoot",5:"ball in hand",6:"defense",7:"pick",8:"no_action",9:"walk",10:"discard"}
    
    # 筛选要处理的视频
    tasks = []
    for clip_id, action_id in annotations.items():
        action_name = labels.get(action_id, "")
        mapped_action = ACTION_MAPPING.get(action_name)
        
        if mapped_action and mapped_action in args.actions:
            video_path = examples_dir / f"{clip_id}.mp4"
            if video_path.exists():
                tasks.append((video_path, clip_id, mapped_action))
    
    print(f"共找到 {len(tasks)} 个相关视频")
    
    if args.limit > 0:
        tasks = tasks[:args.limit]
        print(f"限制处理: {len(tasks)} 个")
    
    # 逐个处理
    success_count = 0
    fail_count = 0
    
    print(f"开始处理（{args.workers} 线程）...")
    start_time = time.time()
    
    # 准备任务参数
    task_args = [(v, c, a, output_dir) for v, c, a in tasks]
    
    # 多线程处理
    with ThreadPoolExecutor(max_workers=args.workers) as executor:
        futures = {executor.submit(process_single_video, ta): ta for ta in task_args}
        
        for i, future in enumerate(as_completed(futures)):
            result = future.result()
            if result:
                success_count += 1
            else:
                fail_count += 1
            
            # 进度
            if (i + 1) % 100 == 0:
                elapsed = time.time() - start_time
                rate = (i + 1) / elapsed
                remaining = (len(tasks) - i - 1) / rate / 60
                print(f"进度: {i+1}/{len(tasks)} | 成功: {success_count} | 失败: {fail_count} | 预计剩余: {remaining:.1f}分钟")
    
    elapsed = time.time() - start_time
    print(f"\n完成! 处理 {len(tasks)} 个视频")
    print(f"成功: {success_count}, 失败: {fail_count}")
    print(f"耗时: {elapsed/60:.1f} 分钟")
    print(f"关键点已保存到: {output_dir}")
    
    # 生成汇总 JSON
    generate_summary(output_dir, args.actions)


def generate_summary(output_dir: Path, actions: List[str]):
    """生成汇总文件"""
    keypoints_files = list(output_dir.glob("*.json"))
    
    # 按动作统计
    action_stats = {a: 0 for a in actions}
    for kf in keypoints_files:
        try:
            with open(kf, 'r', encoding='utf-8') as f:
                data = json.load(f)
                action = data.get("action", "")
                if action in action_stats:
                    action_stats[action] += 1
        except:
            pass
    
    summary = {
        "total_files": len(keypoints_files),
        "action_stats": action_stats,
        "output_dir": str(output_dir)
    }
    
    summary_file = output_dir / "summary.json"
    with open(summary_file, 'w', encoding='utf-8') as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    
    print(f"汇总: {summary_file}")


if __name__ == "__main__":
    main()
