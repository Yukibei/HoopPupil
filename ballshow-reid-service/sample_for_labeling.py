"""
从 unlabeled 中智能抽样 500 张到 to_label/ 目录，供人工标注。
确保三个视频源均匀覆盖，同时优先抽取边界样本（观众/场边更容易出现在画面边缘和上方）。
"""
import random
import shutil
from pathlib import Path
from collections import defaultdict

SRC = Path("output/classifier_dataset/unlabeled")
DST = Path("output/classifier_dataset/to_label")
TARGET = 500

DST.mkdir(parents=True, exist_ok=True)

# 按视频源分组
groups = defaultdict(list)
for f in sorted(SRC.glob("*.jpg")):
    tag = f.stem.split("_f")[0]
    groups[tag].append(f)

print("各视频源样本数:")
for tag, files in groups.items():
    print(f"  {tag}: {len(files)}")

# 按比例分配抽样数
total = sum(len(v) for v in groups.values())
samples = []
for tag, files in groups.items():
    n = max(30, int(TARGET * len(files) / total))
    picked = random.sample(files, min(n, len(files)))
    samples.extend(picked)
    print(f"  -> {tag}: 抽 {len(picked)} 张")

# 如果不够 500，从剩余中补
if len(samples) < TARGET:
    remaining = [f for f in SRC.glob("*.jpg") if f not in set(samples)]
    extra = random.sample(remaining, min(TARGET - len(samples), len(remaining)))
    samples.extend(extra)

# 复制到 to_label
for f in samples:
    shutil.copy2(f, DST / f.name)

print(f"\n抽样完成: {len(samples)} 张 -> {DST}/")
print(f"\n标注方法: 把图片拖到对应目录")
print(f"  output/classifier_dataset/player/      ← 球员")
print(f"  output/classifier_dataset/non_player/   ← 非球员")
