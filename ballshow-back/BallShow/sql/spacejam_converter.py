#!/usr/bin/env python3
"""
SpaceJam 数据集下载与转换脚本

功能：
1. 下载 SpaceJam 数据集（clips + joints）
2. 解析数据集结构
3. 转换为入库格式（bball_nba_star.pose_templates JSON）

使用方法：
    python spacejam_converter.py --download
    python spacejam_converter.py --convert --data-dir /path/to/dataset
"""

import os
import json
import zipfile
import argparse
import urllib.request
from pathlib import Path
from typing import Dict, List, Any, Optional
import numpy as np

# 常量
SPACEJAM_DOWNLOAD_URL = "https://drive.google.com/uc?export=download&id=1hLpbLmLFK2-GIvsmpJelGlEx94yQM2Ts"
DATASET_ZIP_NAME = "dataset.zip"
DEFAULT_OUTPUT_DIR = Path(__file__).parent / "spacejam_output"

# 动作类别映射（SpaceJam -> 我们的系统）
ACTION_MAPPING = {
    "shoot": "shoot",
    "dribble": "dribble",
    "pass": "pass",
    "block": "defend",  # block -> defend
    "dunk": "dunk",
    "layup": "layup",
    "layup_shot": "layup",
    "jump_shot": "shoot",
    "jump_ball": "shoot",
    "stand": "defend",
    "moving": "dribble",
}

# MediaPipe 17 点顺序（与 SpaceJam 的 joint 顺序可能不同，需要映射）
# SpaceJam 使用 OpenPose 格式，共 14 点或 16 点
# 需要根据实际数据调整


def download_dataset(output_dir: Path) -> Path:
    """下载 SpaceJam 数据集"""
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    zip_path = output_dir / DATASET_ZIP_NAME
    
    if zip_path.exists():
        print(f"数据集已存在于: {zip_path}")
        return zip_path
    
    print(f"正在从 Google Drive 下载数据集...")
    print(f"URL: {SPACEJAM_DOWNLOAD_URL}")
    print("注意: 文件较大(~1GB)，请耐心等待...")
    
    # 使用 gdown 或直接下载
    try:
        import gdown
        # gdown 直接下载 Google Drive
        output = str(zip_path)
        gdown.download(SPACEJAM_DOWNLOAD_URL, output, quiet=False)
    except ImportError:
        # 备用方案：使用 urllib
        print("gdown 未安装，使用备用下载方案...")
        urllib.request.urlretrieve(SPACEJAM_DOWNLOAD_URL, zip_path)
    
    print(f"下载完成: {zip_path}")
    return zip_path


def extract_dataset(zip_path: Path, output_dir: Path) -> Path:
    """解压数据集"""
    output_dir = Path(output_dir)
    extract_dir = output_dir / "dataset"
    
    if extract_dir.exists():
        print(f"数据集已解压于: {extract_dir}")
        return extract_dir
    
    print(f"正在解压: {zip_path}")
    with zipfile.ZipFile(zip_path, 'r') as zip_ref:
        zip_ref.extractall(output_dir)
    
    print(f"解压完成: {extract_dir}")
    return extract_dir


def parse_spacejam_structure(dataset_dir: Path) -> Dict[str, Any]:
    """解析 SpaceJam 数据集结构"""
    dataset_dir = Path(dataset_dir)
    
    result = {
        "clips_dir": None,
        "joints_dir": None,
        "annotations_file": None,
        "labels_file": None,
    }
    
    # 查找目录和文件
    for item in dataset_dir.rglob("*"):
        if item.is_dir():
            if "clip" in item.name.lower():
                result["clips_dir"] = item
            elif "joint" in item.name.lower():
                result["joints_dir"] = item
        elif item.is_file():
            if item.suffix == ".json":
                if "annotation" in item.name.lower():
                    result["annotations_file"] = item
                elif "label" in item.name.lower():
                    result["labels_file"] = item
    
    return result


def load_annotations(annotations_file: Path) -> Dict[str, Any]:
    """加载 annotations JSON"""
    if not annotations_file or not annotations_file.exists():
        return {}
    
    with open(annotations_file, 'r') as f:
        return json.load(f)


def load_labels(labels_file: Path) -> Dict[str, int]:
    """加载 labels JSON"""
    if not labels_file or not labels_file.exists():
        return {}
    
    with open(labels_file, 'r') as f:
        return json.load(f)


def convert_joints_to_keypoints(joints: np.ndarray) -> List[Dict[str, Any]]:
    """
    将 SpaceJam 的 joint 坐标转换为我们的 keypoints 格式
    
    SpaceJam 使用 OpenPose 格式 (14 点):
    0: nose, 1: neck, 2: R shoulder, 3: R elbow, 4: R wrist,
    5: L shoulder, 6: L elbow, 7: L wrist, 8: R hip,
    9: R knee, 10: R ankle, 11: L hip, 12: L knee, 13: L ankle
    
    转换为 MediaPipe 17 点格式（需要插值或近似）
    """
    if joints is None or len(joints) == 0:
        return []
    
    keypoints = []
    
    # OpenPose 14 点到 MediaPipe 17 点的映射（近似）
    # 这里需要根据实际情况调整
    op_to_mp_mapping = {
        "nose": "nose",
        "neck": "left_shoulder",  # 近似
        "R shoulder": "right_shoulder",
        "R elbow": "right_elbow",
        "R wrist": "right_wrist",
        "L shoulder": "left_shoulder",
        "L elbow": "left_elbow",
        "L wrist": "left_wrist",
        "R hip": "right_hip",
        "R knee": "right_knee",
        "R ankle": "right_ankle",
        "L hip": "left_hip",
        "L knee": "left_knee",
        "L ankle": "left_ankle",
    }
    
    # 如果 joints 是 14x2 的矩阵
    if len(joints.shape) == 2 and joints.shape[1] >= 2:
        for i, (x, y) in enumerate(joints):
            # 归一化到 [0, 1]
            keypoints.append({
                "name": f"joint_{i}",
                "x": float(x) if x <= 1.0 else float(x) / 1920.0,  # 假设原始宽度1920
                "y": float(y) if y <= 1.0 else float(y) / 1080.0,  # 假设原始高度1080
                "confidence": 1.0
            })
    
    return keypoints


def generate_pose_template(
    player_name: str,
    action_type: str,
    joints: np.ndarray,
    clip_path: Optional[Path] = None
) -> Dict[str, Any]:
    """生成单个 pose template"""
    
    keypoints = convert_joints_to_keypoints(joints)
    
    template = {
        "template_img": str(clip_path) if clip_path else "",
        "keypoints": keypoints,
        "embedding": [],  # 可后续用 /pose/embedding 生成
        "version": "v1",
        "source": "spacejam"
    }
    
    return template


def convert_to_database_format(
    annotations: Dict[str, Any],
    labels: Dict[str, int],
    joints_dir: Path,
    clips_dir: Optional[Path] = None
) -> Dict[int, Dict[str, Any]]:
    """
    转换为数据库格式
    
    返回: { star_id: { action_type: template } }
    """
    # 反转 labels: id -> action_name
    id_to_action = {v: k for k, v in labels.items()}
    
    result = {}
    
    for clip_id, info in annotations.items():
        player_name = info.get("player", "")
        action_id = info.get("label", -1)
        action_name = id_to_action.get(action_id, "")
        
        # 映射动作名称
        mapped_action = ACTION_MAPPING.get(action_name, action_name)
        
        # 加载 joint 数据
        joint_file = joints_dir / f"{clip_id}.npy"
        if joint_file.exists():
            joints = np.load(joint_file)
            # 取第一帧的关键点
            if len(joints.shape) == 3:
                joints = joints[0]  # (14, 2) 或 (14, 3)
        else:
            joints = np.array([])
        
        # 生成 template
        clip_path = clips_dir / f"{clip_id}.mp4" if clips_dir else None
        template = generate_pose_template(
            player_name, mapped_action, joints, clip_path
        )
        
        # TODO: 需要根据 player_name 匹配 star_id
        # 这里先暂存 player_name，后续需要和 bball_nba_star 表做关联
        
        if player_name not in result:
            result[player_name] = {}
        
        result[player_name][mapped_action] = template
    
    return result


def create_star_mapping(spacejam_players: List[str], db_stars: List[Dict]) -> Dict[str, int]:
    """
    创建 SpaceJam 球员名到 star_id 的映射
    
    参数:
        spacejam_players: SpaceJam 中的球员名列表
        db_stars: 数据库中 bball_nba_star 的球星列表
    返回: { spacejam_player_name: star_id }
    """
    mapping = {}
    
    # 构建数据库球星索引（支持中英文名）
    db_name_to_id = {}
    for star in db_stars:
        star_id = star.get("star_id")
        # 英文名
        if star.get("player_name"):
            db_name_to_id[star["player_name"].lower()] = star_id
        # 中文名
        if star.get("player_name_zh"):
            db_name_to_id[star["player_name_zh"].lower()] = star_id
    
    # 匹配
    for player in spacejam_players:
        player_lower = player.lower()
        if player_lower in db_name_to_id:
            mapping[player] = db_name_to_id[player_lower]
        else:
            # 尝试模糊匹配
            for db_name, star_id in db_name_to_id.items():
                if player_lower in db_name or db_name in player_lower:
                    mapping[player] = star_id
                    break
    
    return mapping


def main():
    parser = argparse.ArgumentParser(description="SpaceJam 数据集下载与转换工具")
    parser.add_argument("--download", action="store_true", help="下载数据集")
    parser.add_argument("--convert", action="store_true", help="转换数据格式")
    parser.add_argument("--data-dir", type=str, help="数据集目录（已解压）")
    parser.add_argument("--output-dir", type=str, help="输出目录")
    parser.add_argument("--db-stars", type=str, help="bball_nba_star 表数据（JSON文件）")
    
    args = parser.parse_args()
    
    output_dir = Path(args.output_dir) if args.output_dir else DEFAULT_OUTPUT_DIR
    
    # 下载
    if args.download:
        zip_path = download_dataset(output_dir)
        extract_dir = extract_dataset(zip_path, output_dir)
        print(f"数据集准备完成: {extract_dir}")
        print("请运行 --convert 继续")
        return
    
    # 转换
    if args.convert:
        if not args.data_dir:
            # 尝试默认路径
            args.data_dir = output_dir / "dataset"
        
        data_dir = Path(args.data_dir)
        if not data_dir.exists():
            print(f"数据目录不存在: {data_dir}")
            print("请先运行 --download")
            return
        
        # 解析结构
        structure = parse_spacejam_structure(data_dir)
        print("数据集结构:")
        for k, v in structure.items():
            print(f"  {k}: {v}")
        
        # 加载 annotations
        annotations = load_annotations(structure.get("annotations_file"))
        labels = load_labels(structure.get("labels_file"))
        
        print(f"加载了 {len(annotations)} 条标注")
        
        # 转换
        joints_dir = structure.get("joints_dir")
        clips_dir = structure.get("clips_dir")
        
        if joints_dir:
            result = convert_to_database_format(
                annotations, labels, joints_dir, clips_dir
            )
            
            # 输出
            output_file = output_dir / "pose_templates_raw.json"
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(result, f, ensure_ascii=False, indent=2)
            
            print(f"转换完成，原始数据: {output_file}")
            print(f"共 {len(result)} 个球员")
        else:
            print("未找到 joints 目录，请检查数据集结构")
        
        return
    
    # 默认显示帮助
    parser.print_help()
    print("\n示例:")
    print("  1. 下载数据集: python spacejam_converter.py --download")
    print("  2. 转换格式:   python spacejam_converter.py --convert --data-dir D:/SpaceJam/dataset")


if __name__ == "__main__":
    main()
