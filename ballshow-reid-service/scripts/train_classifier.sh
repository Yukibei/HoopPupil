#!/usr/bin/env bash
# 训练 MobileNetV3-Small player/non-player 二分类器
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

# 激活虚拟环境
if [ -d ".venv/Scripts" ]; then
    source .venv/Scripts/activate
elif [ -d ".venv/bin" ]; then
    source .venv/bin/activate
fi

echo "=== Train Player Classifier ==="
echo "Project root: $PROJECT_ROOT"
echo "Python: $(which python)"
echo ""

python -m app.classifier.train \
    --data-root output/classifier_dataset \
    --epochs 30 \
    --batch-size 32 \
    --lr 1e-3 \
    --img-size 128 \
    --out-dir output/classifier_weights \
    --device cuda

echo ""
echo "=== Done ==="
