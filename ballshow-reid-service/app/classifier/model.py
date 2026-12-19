"""
MobileNetV3-Small 二分类模型构建。
输出: player (1) / non_player (0)
"""
import torch
import torch.nn as nn
from torchvision import models


def build_model(num_classes: int = 2, pretrained: bool = True) -> nn.Module:
    """
    构建 MobileNetV3-Small 二分类器。
    - 使用 ImageNet 预训练权重
    - 替换最后分类头为 2 类
    """
    if pretrained:
        weights = models.MobileNet_V3_Small_Weights.IMAGENET1K_V1
    else:
        weights = None

    model = models.mobilenet_v3_small(weights=weights)

    # 替换分类头
    in_features = model.classifier[-1].in_features
    model.classifier[-1] = nn.Linear(in_features, num_classes)

    return model


def load_classifier(weight_path: str, device: str = "cuda") -> nn.Module:
    """加载训练好的分类器用于推理。"""
    model = build_model(num_classes=2, pretrained=False)
    state = torch.load(weight_path, map_location=device)
    model.load_state_dict(state)
    model.to(device)
    model.eval()
    return model
