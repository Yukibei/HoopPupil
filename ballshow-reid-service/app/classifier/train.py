"""
训练 MobileNetV3-Small player/non-player 二分类器。

用法:
    bash scripts/train_classifier.sh
"""
import argparse
import logging
import time
from pathlib import Path

import torch
import torch.nn as nn
from torch.utils.data import DataLoader

from app.classifier.dataset import build_datasets
from app.classifier.model import build_model

logger = logging.getLogger(__name__)


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Train player classifier")
    p.add_argument("--data-root", default="output/classifier_dataset")
    p.add_argument("--epochs", type=int, default=30)
    p.add_argument("--batch-size", type=int, default=32)
    p.add_argument("--lr", type=float, default=1e-3)
    p.add_argument("--img-size", type=int, default=128)
    p.add_argument("--val-ratio", type=float, default=0.2)
    p.add_argument("--out-dir", default="output/classifier_weights")
    p.add_argument("--device", default="cuda")
    return p.parse_args()


def train_one_epoch(
    model: nn.Module,
    loader: DataLoader,
    criterion: nn.Module,
    optimizer: torch.optim.Optimizer,
    device: str,
) -> dict:
    model.train()
    total_loss, correct, total = 0.0, 0, 0

    for imgs, labels in loader:
        imgs = imgs.to(device)
        labels = labels.to(device)

        optimizer.zero_grad()
        outputs = model(imgs)
        loss = criterion(outputs, labels)
        loss.backward()
        optimizer.step()

        total_loss += loss.item() * imgs.size(0)
        preds = outputs.argmax(dim=1)
        correct += (preds == labels).sum().item()
        total += imgs.size(0)

    return {
        "loss": total_loss / total,
        "acc": correct / total,
    }


@torch.no_grad()
def evaluate(
    model: nn.Module,
    loader: DataLoader,
    criterion: nn.Module,
    device: str,
) -> dict:
    model.eval()
    total_loss, correct, total = 0.0, 0, 0
    tp, fp, fn = 0, 0, 0  # player=positive

    for imgs, labels in loader:
        imgs = imgs.to(device)
        labels = labels.to(device)

        outputs = model(imgs)
        loss = criterion(outputs, labels)

        total_loss += loss.item() * imgs.size(0)
        preds = outputs.argmax(dim=1)
        correct += (preds == labels).sum().item()
        total += imgs.size(0)

        tp += ((preds == 1) & (labels == 1)).sum().item()
        fp += ((preds == 1) & (labels == 0)).sum().item()
        fn += ((preds == 0) & (labels == 1)).sum().item()

    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = (2 * precision * recall / (precision + recall)
          if (precision + recall) > 0 else 0.0)

    return {
        "loss": total_loss / total,
        "acc": correct / total,
        "precision": precision,
        "recall": recall,
        "f1": f1,
    }


def main():
    args = parse_args()
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    # 日志
    log_dir = Path("logs")
    log_dir.mkdir(exist_ok=True)
    log_file = log_dir / f"train_classifier_{time.strftime('%Y%m%d_%H%M%S')}.log"

    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(message)s",
        handlers=[
            logging.StreamHandler(),
            logging.FileHandler(str(log_file), encoding="utf-8"),
        ],
    )

    # 数据
    train_ds, val_ds, stats = build_datasets(
        data_root=args.data_root,
        val_ratio=args.val_ratio,
        img_size=args.img_size,
    )
    logger.info("Dataset stats: %s", stats)

    train_loader = DataLoader(
        train_ds, batch_size=args.batch_size, shuffle=True, num_workers=0,
    )
    val_loader = DataLoader(
        val_ds, batch_size=args.batch_size, shuffle=False, num_workers=0,
    )

    # 模型
    device = args.device if torch.cuda.is_available() else "cpu"
    model = build_model(num_classes=2, pretrained=True).to(device)
    logger.info("Model: MobileNetV3-Small, device=%s", device)

    # 类别权重（处理不均衡）
    n_player = stats["train_player"]
    n_non = stats["train_non_player"]
    weight = torch.tensor(
        [n_player / (n_player + n_non), n_non / (n_player + n_non)],
        dtype=torch.float32,
    ).to(device)
    criterion = nn.CrossEntropyLoss(weight=weight)

    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr,
                                  weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(
        optimizer, T_max=args.epochs,
    )

    # 训练
    best_f1 = 0.0
    best_epoch = 0

    for epoch in range(1, args.epochs + 1):
        t0 = time.time()
        train_metrics = train_one_epoch(
            model, train_loader, criterion, optimizer, device,
        )
        val_metrics = evaluate(model, val_loader, criterion, device)
        scheduler.step()
        elapsed = time.time() - t0

        logger.info(
            "Epoch %02d/%02d (%.1fs)  "
            "train_loss=%.4f train_acc=%.3f  "
            "val_loss=%.4f val_acc=%.3f  "
            "P=%.3f R=%.3f F1=%.3f",
            epoch, args.epochs, elapsed,
            train_metrics["loss"], train_metrics["acc"],
            val_metrics["loss"], val_metrics["acc"],
            val_metrics["precision"], val_metrics["recall"],
            val_metrics["f1"],
        )

        if val_metrics["f1"] > best_f1:
            best_f1 = val_metrics["f1"]
            best_epoch = epoch
            save_path = out_dir / "best_player_classifier.pth"
            torch.save(model.state_dict(), str(save_path))
            logger.info("  -> New best F1=%.3f, saved to %s",
                        best_f1, save_path)

    # 保存最终模型
    final_path = out_dir / "final_player_classifier.pth"
    torch.save(model.state_dict(), str(final_path))
    logger.info("Training complete. Best F1=%.3f at epoch %d",
                best_f1, best_epoch)
    logger.info("Best model: %s", out_dir / "best_player_classifier.pth")
    logger.info("Final model: %s", final_path)


if __name__ == "__main__":
    main()
