"""
推理接口：对单张裁剪图判断 player / non_player。
供 pipeline.py 在 ReID 之前调用。
"""
import numpy as np
import torch
from PIL import Image

from app.classifier.dataset import (
    LABEL_NAMES, LABEL_PLAYER, val_transforms,
)
from app.classifier.model import load_classifier


class PlayerClassifier:
    """轻量球员分类器，在 ReID 前过滤非球员。"""

    def __init__(self, weight_path: str, device: str = "cuda",
                 threshold: float = 0.5, img_size: int = 128):
        self.device = device if torch.cuda.is_available() else "cpu"
        self.model = load_classifier(weight_path, self.device)
        self.transform = val_transforms(img_size)
        self.threshold = threshold

    @torch.no_grad()
    def predict(self, crop_bgr: np.ndarray) -> dict:
        """
        输入: BGR numpy 裁剪图 (H, W, 3)
        输出: {"label": 0/1, "name": str, "confidence": float,
               "is_player": bool}
        """
        # BGR -> RGB -> PIL
        rgb = crop_bgr[:, :, ::-1]
        pil_img = Image.fromarray(rgb)
        tensor = self.transform(pil_img).unsqueeze(0).to(self.device)

        logits = self.model(tensor)
        probs = torch.softmax(logits, dim=1)[0]
        pred_label = probs.argmax().item()
        confidence = probs[pred_label].item()

        return {
            "label": pred_label,
            "name": LABEL_NAMES[pred_label],
            "confidence": confidence,
            "is_player": pred_label == LABEL_PLAYER,
        }

    def is_player(self, crop_bgr: np.ndarray) -> bool:
        """简单判断接口。"""
        return self.predict(crop_bgr)["is_player"]
