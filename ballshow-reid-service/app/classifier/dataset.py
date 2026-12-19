"""
Player / Non-player 二分类数据集。
支持从 output/classifier_dataset/{player, non_player} 目录加载，
自动按比例拆分 train / val。
"""
import random
from pathlib import Path
from typing import List, Tuple

import torch
from PIL import Image
from torch.utils.data import Dataset
from torchvision import transforms


# ---------- 标签定义 ----------
LABEL_PLAYER = 1
LABEL_NON_PLAYER = 0
LABEL_NAMES = {LABEL_NON_PLAYER: "non_player", LABEL_PLAYER: "player"}


# ---------- 数据增强 ----------
def train_transforms(size: int = 128) -> transforms.Compose:
    return transforms.Compose([
        transforms.Resize((size, int(size * 0.75))),
        transforms.RandomHorizontalFlip(),
        transforms.RandomRotation(10),
        transforms.ColorJitter(brightness=0.2, contrast=0.2,
                               saturation=0.2, hue=0.05),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406],
                             [0.229, 0.224, 0.225]),
    ])


def val_transforms(size: int = 128) -> transforms.Compose:
    return transforms.Compose([
        transforms.Resize((size, int(size * 0.75))),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406],
                             [0.229, 0.224, 0.225]),
    ])


# ---------- Dataset ----------
class PlayerDataset(Dataset):
    """从文件路径列表加载图片 + 标签。"""

    def __init__(self, samples: List[Tuple[Path, int]],
                 transform: transforms.Compose):
        self.samples = samples
        self.transform = transform

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, idx: int):
        path, label = self.samples[idx]
        img = Image.open(path).convert("RGB")
        img = self.transform(img)
        return img, torch.tensor(label, dtype=torch.long)


# ---------- 数据集构建 ----------
def build_datasets(
    data_root: str = "output/classifier_dataset",
    val_ratio: float = 0.2,
    seed: int = 42,
    img_size: int = 128,
) -> Tuple[PlayerDataset, PlayerDataset, dict]:
    """
    从 data_root/{player, non_player} 构建 train/val 数据集。
    返回 (train_dataset, val_dataset, stats_dict)
    """
    root = Path(data_root)
    player_dir = root / "player"
    non_player_dir = root / "non_player"

    samples: List[Tuple[Path, int]] = []
    for f in sorted(player_dir.glob("*.jpg")):
        samples.append((f, LABEL_PLAYER))
    for f in sorted(non_player_dir.glob("*.jpg")):
        samples.append((f, LABEL_NON_PLAYER))

    random.seed(seed)
    random.shuffle(samples)

    split = int(len(samples) * (1 - val_ratio))
    train_samples = samples[:split]
    val_samples = samples[split:]

    train_ds = PlayerDataset(train_samples, train_transforms(img_size))
    val_ds = PlayerDataset(val_samples, val_transforms(img_size))

    stats = {
        "total": len(samples),
        "train": len(train_samples),
        "val": len(val_samples),
        "train_player": sum(1 for _, l in train_samples if l == LABEL_PLAYER),
        "train_non_player": sum(1 for _, l in train_samples
                                if l == LABEL_NON_PLAYER),
        "val_player": sum(1 for _, l in val_samples if l == LABEL_PLAYER),
        "val_non_player": sum(1 for _, l in val_samples
                              if l == LABEL_NON_PLAYER),
    }
    return train_ds, val_ds, stats
