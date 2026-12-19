"""PP-TSM 权重转换：Paddle → PyTorch → ONNX。

绕过 paddle2onnx 的 DLL 兼容性问题，
直接将 Paddle 权重映射到 PyTorch TSM 网络并导出 ONNX。
"""

import os
os.environ["FLAGS_enable_pir_api"] = "1"

import sys
from pathlib import Path
from collections import OrderedDict

import numpy as np
import torch
import torch.nn as nn

SCRIPT_DIR = Path(__file__).resolve().parent
PDPARAMS = SCRIPT_DIR / "ppTSM_k400_uniform_distill.pdparams"
ONNX_OUT = SCRIPT_DIR / "pp_tsm_basketball_7cls.onnx"
NUM_SEG = 8
NUM_CLASSES = 400


# ── Temporal Shift Module ──

class TemporalShift(nn.Module):
    def __init__(self, n_segment=8, shift_ratio=0.125):
        super().__init__()
        self.n_segment = n_segment
        self.shift_ratio = shift_ratio

    def forward(self, x):
        nt, c, h, w = x.shape
        t = self.n_segment
        n = nt // t
        x = x.view(n, t, c, h, w)
        fold = int(c * self.shift_ratio)
        out = torch.zeros_like(x)
        out[:, :-1, :fold] = x[:, 1:, :fold]
        out[:, 1:, fold:2*fold] = x[:, :-1, fold:2*fold]
        out[:, :, 2*fold:] = x[:, :, 2*fold:]
        return out.view(nt, c, h, w)


# ── ConvBN (匹配 PaddleVideo 的 ConvBNLayer) ──

class ConvBN(nn.Module):
    def __init__(self, in_ch, out_ch, kernel, stride=1, groups=1, act=True):
        super().__init__()
        pad = kernel // 2
        self.conv = nn.Conv2d(in_ch, out_ch, kernel, stride, pad, groups=groups, bias=False)
        self.bn = nn.BatchNorm2d(out_ch)
        self.act = nn.ReLU(inplace=True) if act else nn.Identity()

    def forward(self, x):
        return self.act(self.bn(self.conv(x)))


# ── Bottleneck (匹配 PaddleVideo 的 BottleneckBlock) ──

class Bottleneck(nn.Module):
    def __init__(self, in_ch, mid_ch, out_ch, stride=1, shortcut=True, num_seg=8):
        super().__init__()
        self.tsm = TemporalShift(n_segment=num_seg)
        self.conv0 = ConvBN(in_ch, mid_ch, 1)
        self.conv1 = ConvBN(mid_ch, mid_ch, 3, stride=stride)
        self.conv2 = ConvBN(mid_ch, out_ch, 1, act=False)
        self.short = None if shortcut else ConvBN(in_ch, out_ch, 1, stride=stride, act=False)
        self.relu = nn.ReLU(inplace=True)

    def forward(self, x):
        identity = x
        x = self.tsm(x)
        x = self.conv0(x)
        x = self.conv1(x)
        x = self.conv2(x)
        if self.short is not None:
            identity = self.short(identity)
        return self.relu(x + identity)


# ── ResNet50_vd TSM Backbone ──

class ResNet50vdTSM(nn.Module):
    """ResNet50_vd + TSM，匹配 PaddleVideo 的 ResNetTweaksTSM(depth=50)。

    ResNet50_vd: 3 个 stem conv + 4 个 stage [3,4,6,3]
    """

    def __init__(self, num_seg=8):
        super().__init__()
        self.num_seg = num_seg

        # Stem: 3 个 conv（ResNet_vd 风格）
        self.conv1_1 = ConvBN(3, 32, 3, stride=2)
        self.conv1_2 = ConvBN(32, 32, 3)
        self.conv1_3 = ConvBN(32, 64, 3)
        self.pool = nn.MaxPool2d(3, 2, 1)

        # Stage 定义: (blocks, in_ch, mid_ch, out_ch, stride)
        stage_cfg = [
            (3, 64, 64, 256, 1),
            (4, 256, 128, 512, 2),
            (6, 512, 256, 1024, 2),
            (3, 1024, 512, 2048, 2),
        ]

        self.stages = nn.ModuleList()
        for n_blocks, in_ch, mid_ch, out_ch, stride in stage_cfg:
            blocks = []
            for i in range(n_blocks):
                s = stride if i == 0 else 1
                ic = in_ch if i == 0 else out_ch
                shortcut = (ic == out_ch)
                blocks.append(Bottleneck(ic, mid_ch, out_ch, stride=s,
                                         shortcut=shortcut, num_seg=num_seg))
            self.stages.append(nn.Sequential(*blocks))

        self.avgpool = nn.AdaptiveAvgPool2d(1)

    def forward(self, x):
        x = self.conv1_1(x)
        x = self.conv1_2(x)
        x = self.conv1_3(x)
        x = self.pool(x)
        for stage in self.stages:
            x = stage(x)
        x = self.avgpool(x)
        return x.flatten(1)


# ── 完整 PP-TSM 模型 ──

class PPTSM(nn.Module):
    def __init__(self, num_seg=8, num_classes=400):
        super().__init__()
        self.num_seg = num_seg
        self.backbone = ResNet50vdTSM(num_seg=num_seg)
        self.fc = nn.Linear(2048, num_classes)

    def forward(self, x):
        # x: [1, T*C, H, W] = [1, 24, 224, 224]
        b = x.shape[0]
        x = x.reshape(b * self.num_seg, 3, 224, 224)
        feat = self.backbone(x)  # [B*T, 2048]
        feat = feat.reshape(b, self.num_seg, -1).mean(dim=1)
        return self.fc(feat)


# ── Paddle → PyTorch 权重映射 ──

def convert_paddle_to_pytorch(paddle_sd: dict, model: PPTSM) -> dict:
    """将 PaddleVideo PP-TSM 权重映射到 PyTorch 模型。"""

    # Paddle key 格式: backbone.bb_{stage}_{block}.conv{i}._conv.weight
    # PyTorch key 格式: backbone.stages.{stage}.{block}.conv{i}.conv.weight
    pt_sd = OrderedDict()
    model_keys = set(model.state_dict().keys())

    def _map_key(paddle_key: str) -> str | None:
        k = paddle_key

        # head.fc.weight → fc.weight
        if k.startswith("head."):
            return k[5:]  # "head.fc.weight" → "fc.weight"

        if not k.startswith("backbone."):
            return None
        k = k[9:]  # strip "backbone."

        # conv1_1, conv1_2, conv1_3 → backbone.conv1_1, ...
        for stem in ("conv1_1", "conv1_2", "conv1_3"):
            if k.startswith(stem):
                rest = k[len(stem):]
                return f"backbone.{stem}" + _map_layer_suffix(rest)

        # bb_X_Y → backbone.stages.X.Y
        if k.startswith("bb_"):
            parts = k.split(".", 1)
            prefix = parts[0]  # "bb_0_0"
            rest = "." + parts[1] if len(parts) > 1 else ""
            nums = prefix[3:].split("_")
            stage, block = int(nums[0]), int(nums[1])
            return f"backbone.stages.{stage}.{block}" + _map_layer_suffix(rest)

        return None

    def _map_layer_suffix(rest: str) -> str:
        """Map: .conv0._conv.weight → .conv0.conv.weight etc."""
        rest = rest.replace("._conv.", ".conv.")
        rest = rest.replace("._batch_norm.weight", ".bn.weight")
        rest = rest.replace("._batch_norm.bias", ".bn.bias")
        rest = rest.replace("._batch_norm._mean", ".bn.running_mean")
        rest = rest.replace("._batch_norm._variance", ".bn.running_var")
        # short layer
        rest = rest.replace(".short.", ".short.")
        return rest

    matched = 0
    missing_pt = []
    for paddle_key, paddle_val in paddle_sd.items():
        pt_key = _map_key(paddle_key)
        if pt_key is None:
            continue
        if pt_key not in model_keys:
            missing_pt.append(pt_key)
            continue

        # Paddle Conv2D weight: [out, in, kh, kw] — same as PyTorch
        # Paddle Linear weight: [in, out] — PyTorch expects [out, in]
        val = paddle_val.numpy() if hasattr(paddle_val, 'numpy') else np.array(paddle_val)
        if pt_key == "fc.weight":
            val = val.T  # Paddle [2048, 400] → PyTorch [400, 2048]
        pt_sd[pt_key] = torch.from_numpy(val)
        matched += 1

    print(f"  权重映射: {matched}/{len(paddle_sd)} matched, {len(missing_pt)} unmapped PT keys")
    if missing_pt[:5]:
        print(f"  未匹配的前5个: {missing_pt[:5]}")

    return pt_sd


def main():
    print("[1/4] Loading Paddle weights...")
    import paddle
    paddle_sd = paddle.load(str(PDPARAMS))
    print(f"  Loaded {len(paddle_sd)} Paddle parameters")

    print("[2/4] Building PyTorch PP-TSM model...")
    model = PPTSM(num_seg=NUM_SEG, num_classes=NUM_CLASSES)
    model.eval()

    print("[3/4] Converting weights...")
    pt_sd = convert_paddle_to_pytorch(paddle_sd, model)
    load_result = model.load_state_dict(pt_sd, strict=False)
    print(f"  Missing: {len(load_result.missing_keys)}, Unexpected: {len(load_result.unexpected_keys)}")
    if load_result.missing_keys:
        print(f"  Missing keys sample: {load_result.missing_keys[:5]}")

    # 验证
    dummy = torch.randn(1, 24, 224, 224)
    with torch.no_grad():
        out = model(dummy)
    print(f"  Inference OK, output: {out.shape}")

    print("[4/4] Exporting ONNX...")
    torch.onnx.export(
        model, dummy, str(ONNX_OUT),
        input_names=["data"],
        output_names=["output"],
        opset_version=12,
        dynamic_axes={"data": {0: "batch"}},
    )

    if ONNX_OUT.exists():
        print(f"  ONNX: {ONNX_OUT} ({ONNX_OUT.stat().st_size / (1024*1024):.1f} MB)")
        print(f"\nDone! Restart algorithm service → /action/health will return ok.")
    else:
        print("  ONNX export FAILED")
        sys.exit(1)


if __name__ == "__main__":
    main()
