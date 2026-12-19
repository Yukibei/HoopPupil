"""PP-TSM PaddlePaddle → ONNX 转换脚本。

使用方法:
  1. 安装转换依赖（独立于算法服务环境）:
       uv pip install paddlepaddle paddle2onnx
  2. 下载预训练权重 (PaddleVideo basketball PP-TSM)
  3. 通过 scripts 入口运行:
       bash scripts/ai.sh export-pptsm-onnx --model_dir <paddle_model_dir>
     或直接运行:
       cd ballshow-reid-service && uv run python tools/export_pptsm_onnx.py --model_dir <paddle_model_dir>

转换后的 ONNX 模型将用 onnxruntime-gpu 在算法服务中推理，
与现有 PyTorch 环境共存，避免 PaddlePaddle 框架依赖。
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path


def export(model_dir: str, save_file: str, opset: int = 12) -> None:
    try:
        import paddle2onnx  # noqa: F401
    except ImportError:
        print("请先安装 paddle2onnx:  uv pip install paddlepaddle paddle2onnx")
        sys.exit(1)

    model_dir_path = Path(model_dir)
    model_file = str(model_dir_path / "inference.pdmodel")
    params_file = str(model_dir_path / "inference.pdiparams")

    for f in (model_file, params_file):
        if not Path(f).exists():
            print(f"文件不存在: {f}")
            sys.exit(1)

    save_path = Path(save_file)
    save_path.parent.mkdir(parents=True, exist_ok=True)

    import paddle2onnx as p2o

    p2o.export(
        model_file,
        params_file,
        str(save_path),
        opset_version=opset,
        enable_onnx_checker=True,
    )
    print(f"ONNX 模型已导出: {save_path} (opset={opset})")


def main() -> None:
    parser = argparse.ArgumentParser(description="PP-TSM PaddlePaddle → ONNX 转换")
    parser.add_argument("--model_dir", required=True, help="PaddlePaddle 推理模型目录")
    parser.add_argument(
        "--save_file",
        default="models/action/pp_tsm_basketball_7cls.onnx",
        help="ONNX 输出路径",
    )
    parser.add_argument("--opset", type=int, default=12, help="ONNX opset 版本")
    args = parser.parse_args()
    export(args.model_dir, args.save_file, args.opset)


if __name__ == "__main__":
    main()
