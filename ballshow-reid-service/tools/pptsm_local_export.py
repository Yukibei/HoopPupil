"""PP-TSM 本地导出：.pdparams → Paddle 推理模型 → ONNX

不需要克隆 PaddleVideo 仓库，直接用 paddlepaddle SDK 构建模型并导出。

用法:
    cd ballshow-reid-service
    uv run python tools/pptsm_local_export.py
"""

from __future__ import annotations

import logging
import sys
from pathlib import Path

logging.basicConfig(level=logging.INFO, format="[%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

MODEL_DIR = Path(__file__).resolve().parents[1] / "models" / "action"
PDPARAMS_PATH = MODEL_DIR / "ppTSM_k400_uniform_distill.pdparams"
INFERENCE_DIR = MODEL_DIR / "_paddle_inference"
ONNX_OUTPUT = MODEL_DIR / "pp_tsm_basketball_7cls.onnx"

NUM_CLASSES = 400  # Kinetics-400 预训练，后续微调改为 7
NUM_SEG = 8
TARGET_SIZE = 224


def build_pptsm_model():
    """构建 PP-TSM 模型（ResNet50 + TSM）。"""
    import paddle
    import paddle.nn as nn

    class TemporalShift(nn.Layer):
        def __init__(self, n_segment=8, shift_ratio=0.125):
            super().__init__()
            self.n_segment = n_segment
            self.shift_ratio = shift_ratio

        def forward(self, x):
            # x: [N*T, C, H, W]
            nt, c, h, w = x.shape
            n = nt // self.n_segment
            t = self.n_segment
            x = x.reshape([n, t, c, h, w])

            fold = int(c * self.shift_ratio)
            out = paddle.zeros_like(x)
            # shift left
            out[:, :-1, :fold] = x[:, 1:, :fold]
            # shift right
            out[:, 1:, fold:2*fold] = x[:, :-1, fold:2*fold]
            # no shift
            out[:, :, 2*fold:] = x[:, :, 2*fold:]

            return out.reshape([nt, c, h, w])

    class PPTSMResNet50(nn.Layer):
        def __init__(self, num_classes=400, num_seg=8):
            super().__init__()
            self.num_seg = num_seg

            # 用 ResNet50 作为 backbone
            from paddle.vision.models import resnet50
            base = resnet50(pretrained=False)

            self.tsm = TemporalShift(n_segment=num_seg)

            # 提取 ResNet50 的各层
            self.conv1 = base.conv1
            self.bn1 = base.bn1
            self.relu = base.relu
            self.maxpool = base.maxpool
            self.layer1 = base.layer1
            self.layer2 = base.layer2
            self.layer3 = base.layer3
            self.layer4 = base.layer4
            self.avgpool = base.avgpool

            self.fc = nn.Linear(2048, num_classes)

        def forward(self, x):
            # x: [B, T*C, H, W]  PP-TSM 格式
            b = x.shape[0]
            # reshape to [B*T, C, H, W]
            x = x.reshape([b * self.num_seg, 3, TARGET_SIZE, TARGET_SIZE])

            x = self.tsm(x)
            x = self.conv1(x)
            x = self.bn1(x)
            x = self.relu(x)
            x = self.maxpool(x)
            x = self.layer1(x)
            x = self.layer2(x)
            x = self.layer3(x)
            x = self.layer4(x)
            x = self.avgpool(x)
            x = x.flatten(1)

            # [B*T, 2048] → [B, T, 2048] → mean → [B, 2048]
            x = x.reshape([b, self.num_seg, -1])
            x = x.mean(axis=1)
            x = self.fc(x)
            return x

    return PPTSMResNet50(num_classes=NUM_CLASSES, num_seg=NUM_SEG)


def export_to_paddle_inference():
    """导出 Paddle 推理模型。"""
    import paddle

    logger.info("构建 PP-TSM 模型...")
    model = build_pptsm_model()

    logger.info("加载预训练权重: %s", PDPARAMS_PATH)
    state_dict = paddle.load(str(PDPARAMS_PATH))
    # PP-TSM 的权重可能有前缀，尝试兼容
    compatible = {}
    model_keys = set(model.state_dict().keys())
    for k, v in state_dict.items():
        # 去掉常见前缀
        clean_key = k
        for prefix in ("backbone.", "head.", ""):
            if k.startswith(prefix) and prefix:
                clean_key = k[len(prefix):]
                break
        if clean_key in model_keys:
            compatible[clean_key] = v
        elif k in model_keys:
            compatible[k] = v

    logger.info("权重匹配: %d/%d (模型参数: %d)", len(compatible), len(state_dict), len(model_keys))

    if compatible:
        model.set_state_dict(compatible)
    else:
        logger.warning("无法匹配权重，使用随机初始化（仅用于验证管道，精度不可靠）")

    model.eval()

    INFERENCE_DIR.mkdir(parents=True, exist_ok=True)
    input_spec = [paddle.static.InputSpec(
        shape=[1, NUM_SEG * 3, TARGET_SIZE, TARGET_SIZE],
        dtype="float32",
        name="data",
    )]

    logger.info("导出 Paddle 推理模型到: %s", INFERENCE_DIR)
    paddle.jit.save(model, str(INFERENCE_DIR / "ppTSM"), input_spec=input_spec)

    pdmodel = INFERENCE_DIR / "ppTSM.pdmodel"
    pdiparams = INFERENCE_DIR / "ppTSM.pdiparams"
    if pdmodel.exists() and pdiparams.exists():
        logger.info("Paddle 推理模型导出成功:")
        logger.info("  %s (%.1f KB)", pdmodel, pdmodel.stat().st_size / 1024)
        logger.info("  %s (%.1f MB)", pdiparams, pdiparams.stat().st_size / (1024 * 1024))
        return True
    else:
        logger.error("导出失败")
        return False


def convert_to_onnx():
    """Paddle 推理模型 → ONNX。"""
    import paddle2onnx

    pdmodel = str(INFERENCE_DIR / "ppTSM.pdmodel")
    pdiparams = str(INFERENCE_DIR / "ppTSM.pdiparams")

    logger.info("转换为 ONNX: %s", ONNX_OUTPUT)
    paddle2onnx.export(
        pdmodel,
        pdiparams,
        str(ONNX_OUTPUT),
        opset_version=12,
        enable_onnx_checker=True,
    )

    if ONNX_OUTPUT.exists():
        logger.info("ONNX 模型已生成: %s (%.1f MB)",
                     ONNX_OUTPUT, ONNX_OUTPUT.stat().st_size / (1024 * 1024))
        return True
    return False


def main() -> None:
    if ONNX_OUTPUT.exists():
        logger.info("ONNX 模型已存在: %s (跳过)", ONNX_OUTPUT)
        return

    if not PDPARAMS_PATH.exists():
        logger.error("权重文件不存在: %s", PDPARAMS_PATH)
        logger.error("请先下载: uv run python tools/fetch_pptsm_lightweight.py")
        sys.exit(1)

    try:
        import paddle  # noqa: F401
    except ImportError:
        logger.error("paddlepaddle 未安装，请执行: uv pip install paddlepaddle paddle2onnx")
        sys.exit(1)

    if not export_to_paddle_inference():
        sys.exit(1)

    if not convert_to_onnx():
        sys.exit(1)

    logger.info("")
    logger.info("完成！重启算法服务后 /action/health 将返回 ok")


if __name__ == "__main__":
    main()
