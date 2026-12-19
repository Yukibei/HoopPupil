"""PP-TSM 篮球 7 类专用模型构建。

从 K400 预训练权重中提取篮球相关类的 fc 行向量，
加权组合为 7 类 fc 头，backbone 保持冻结，导出 ONNX。

无需训练数据，纯权重工程。

用法:
    cd ballshow-reid-service
    PYTHONIOENCODING=utf-8 uv run python tools/build_basketball_7cls.py
"""

from __future__ import annotations

import os

os.environ["FLAGS_enable_pir_api"] = "1"

import sys
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn

# 复用 do_export.py 中的模型定义
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "models" / "action"))
from do_export import PPTSM, convert_paddle_to_pytorch

SCRIPT_DIR = Path(__file__).resolve().parent
MODEL_DIR = SCRIPT_DIR.parent / "models" / "action"
PDPARAMS = MODEL_DIR / "ppTSM_k400_uniform_distill.pdparams"
ONNX_OUT = MODEL_DIR / "pp_tsm_basketball_7cls.onnx"
NUM_SEG = 8

# ── K400 → 篮球 7 类权重迁移映射 ──
# 格式: basketball_class_id → [(k400_class_id, weight), ...]
# 每个篮球类由 1~3 个 K400 类的 fc 权重向量加权组合

HEAD_TRANSFER_MAP: dict[int, list[tuple[int, float]]] = {
    # 0: three_pointer ← shooting_basketball
    0: [(296, 1.0)],
    # 1: two_pointer ← shooting_basketball(0.8) + playing_basketball(0.2)
    1: [(296, 0.8), (220, 0.2)],
    # 2: dunk ← dunking_basketball
    2: [(107, 1.0)],
    # 3: free_throw ← shooting_basketball(0.7) + catching_or_throwing_baseball(0.3)
    3: [(296, 0.7), (48, 0.3)],
    # 4: jump_ball ← high_jump(0.5) + long_jump(0.3) + playing_basketball(0.2)
    4: [(151, 0.5), (182, 0.3), (220, 0.2)],
    # 5: block ← dunking_basketball(0.4) + playing_basketball(0.3) + high_jump(0.3)
    5: [(107, 0.4), (220, 0.3), (151, 0.3)],
    # 6: steal ← dribbling_basketball(0.7) + playing_basketball(0.3)
    6: [(99, 0.7), (220, 0.3)],
}

BASKETBALL_LABELS = [
    "three_pointer", "two_pointer", "dunk", "free_throw",
    "jump_ball", "block", "steal",
]


def build_7cls_head(k400_fc_weight: torch.Tensor, k400_fc_bias: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
    """从 K400 的 [400, 2048] fc 权重中构建 [7, 2048] 篮球专用头。"""
    new_weight = torch.zeros(7, k400_fc_weight.shape[1])
    new_bias = torch.zeros(7)

    for bball_id, sources in HEAD_TRANSFER_MAP.items():
        for k400_id, w in sources:
            new_weight[bball_id] += k400_fc_weight[k400_id] * w
            new_bias[bball_id] += k400_fc_bias[k400_id] * w

    return new_weight, new_bias


def main():
    print("=" * 60)
    print("  PP-TSM 篮球 7 类专用模型构建")
    print("=" * 60)

    if not PDPARAMS.exists():
        print(f"\n[ERROR] K400 权重文件不存在: {PDPARAMS}")
        print("请先运行: uv run python tools/fetch_pptsm_lightweight.py")
        sys.exit(1)

    # ── Step 1: 加载 K400 权重到 400 类模型 ──
    print("\n[1/5] 加载 K400 Paddle 权重...")
    import paddle
    paddle_sd = paddle.load(str(PDPARAMS))
    print(f"  Paddle 参数: {len(paddle_sd)} 个")

    print("[2/5] 构建 K400 PyTorch 模型并映射权重...")
    k400_model = PPTSM(num_seg=NUM_SEG, num_classes=400)
    k400_model.eval()
    pt_sd = convert_paddle_to_pytorch(paddle_sd, k400_model)
    k400_model.load_state_dict(pt_sd, strict=False)

    # ── Step 2: 提取 fc 权重，构建 7 类头 ──
    print("[3/5] 从 K400 fc 层构建篮球 7 类头...")
    k400_fc_w = k400_model.fc.weight.data   # [400, 2048]
    k400_fc_b = k400_model.fc.bias.data     # [400]
    new_fc_w, new_fc_b = build_7cls_head(k400_fc_w, k400_fc_b)

    print("  权重迁移详情:")
    for bball_id, label in enumerate(BASKETBALL_LABELS):
        sources = HEAD_TRANSFER_MAP[bball_id]
        src_desc = " + ".join(f"K400#{k}*{w}" for k, w in sources)
        norm = float(new_fc_w[bball_id].norm())
        print(f"    {bball_id}: {label:15s} ← {src_desc:45s} (L2={norm:.2f})")

    # ── Step 3: 组装 7 类模型 ──
    print("[4/5] 组装篮球 7 类模型...")
    bball_model = PPTSM(num_seg=NUM_SEG, num_classes=7)
    bball_model.eval()

    # 复制 backbone 权重
    backbone_sd = {k: v for k, v in k400_model.state_dict().items() if k.startswith("backbone.")}
    bball_model.load_state_dict(backbone_sd, strict=False)

    # 设置 7 类 fc 权重
    bball_model.fc.weight.data.copy_(new_fc_w)
    bball_model.fc.bias.data.copy_(new_fc_b)

    # 验证
    dummy = torch.randn(1, 24, 224, 224)
    with torch.no_grad():
        out = bball_model(dummy)
    probs = torch.softmax(out, dim=-1)[0]
    print(f"  推理验证: 输出 shape={out.shape}")
    top3 = probs.argsort(descending=True)[:3]
    for rank, idx in enumerate(top3):
        print(f"    Top-{rank+1}: {BASKETBALL_LABELS[idx]} ({probs[idx]:.3f})")

    # ── Step 4: 导出 ONNX ──
    print("[5/5] 导出 ONNX...")
    # 备份旧模型
    if ONNX_OUT.exists():
        backup = ONNX_OUT.with_suffix(".onnx.k400_backup")
        if not backup.exists():
            ONNX_OUT.rename(backup)
            print(f"  旧模型备份到: {backup.name}")
        else:
            ONNX_OUT.unlink()
    # 同时删除可能存在的 .onnx.data 外部权重文件
    data_file = Path(str(ONNX_OUT) + ".data")
    if data_file.exists():
        data_file_backup = Path(str(backup) + ".data") if backup else None
        if data_file_backup and not data_file_backup.exists():
            data_file.rename(data_file_backup)
        else:
            data_file.unlink()

    torch.onnx.export(
        bball_model, dummy, str(ONNX_OUT),
        input_names=["data"],
        output_names=["output"],
        opset_version=12,
        dynamic_axes={"data": {0: "batch"}},
    )

    if ONNX_OUT.exists():
        size_mb = ONNX_OUT.stat().st_size / (1024 * 1024)
        data_file = Path(str(ONNX_OUT) + ".data")
        total = size_mb
        if data_file.exists():
            total += data_file.stat().st_size / (1024 * 1024)
        print(f"  ONNX 模型: {ONNX_OUT.name} ({total:.1f} MB)")
    else:
        print("  ONNX 导出失败")
        sys.exit(1)

    # ── 验证 ONNX ──
    print("\n验证 ONNX 模型...")
    import onnxruntime as ort
    sess = ort.InferenceSession(str(ONNX_OUT), providers=["CPUExecutionProvider"])
    inp_info = sess.get_inputs()[0]
    out_info = sess.get_outputs()[0]
    print(f"  输入: {inp_info.name} {inp_info.shape}")
    print(f"  输出: {out_info.name} {out_info.shape}")

    onnx_out = sess.run([out_info.name], {inp_info.name: dummy.numpy()})[0]
    onnx_probs = np.exp(onnx_out[0] - onnx_out[0].max())
    onnx_probs = onnx_probs / onnx_probs.sum()
    top3_onnx = onnx_probs.argsort()[::-1][:3]
    for rank, idx in enumerate(top3_onnx):
        print(f"    Top-{rank+1}: {BASKETBALL_LABELS[idx]} ({onnx_probs[idx]:.3f})")

    print(f"\n{'=' * 60}")
    print(f"  完成！篮球 7 类专用模型已生成。")
    print(f"  模型: {ONNX_OUT}")
    print(f"  输出: 7 类 (三分球/两分球/扣篮/罚球/跳球/盖帽/抢断)")
    print(f"  重启算法服务后 /action/classify 直接返回 7 类结果。")
    print(f"{'=' * 60}")


if __name__ == "__main__":
    main()
