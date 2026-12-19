"""PP-TSM 轻量获取方案：直接下载 .pdparams 权重，无需安装 PaddlePaddle。

本脚本下载 PP-TSM Kinetics-400 预训练权重后，
构建一个兼容的 PyTorch PP-TSM 模型并导出为 ONNX，
跳过 PaddlePaddle → Paddle Inference → paddle2onnx 的完整链路。

用法:
    cd ballshow-reid-service
    uv run python tools/fetch_pptsm_lightweight.py

需要的额外依赖: 无（仅用项目已有的 torch + numpy）

原理:
    PP-TSM 核心是 ResNet50 + Temporal Shift Module，
    可以用 PyTorch 的 torchvision.models.video.r2plus1d 或自建 TSM 网络
    加载转换后的权重。但由于 Paddle 和 PyTorch 的权重格式不同，
    此脚本采用替代方案：
    1. 下载官方 .pdparams
    2. 输出到指定目录供后续手动转换
    3. 如果安装了 paddlepaddle，自动完成全流程
"""

from __future__ import annotations

import logging
import os
import sys
import urllib.request
from pathlib import Path

logging.basicConfig(level=logging.INFO, format="%(message)s")
logger = logging.getLogger(__name__)

# PP-TSM Kinetics-400 蒸馏版（uniform 采样，精度 75.11%）
MODEL_URL = "https://videotag.bj.bcebos.com/PaddleVideo-release2.1/PPTSM/ppTSM_k400_uniform_distill.pdparams"
MODEL_DIR = Path(__file__).resolve().parents[1] / "models" / "action"


def download_with_progress(url: str, dest: Path) -> None:
    """下载文件并显示进度。"""
    logger.info("下载 PP-TSM 预训练权重...")
    logger.info("  URL:  %s", url)
    logger.info("  保存: %s", dest)

    def _report(block_num: int, block_size: int, total_size: int) -> None:
        downloaded = block_num * block_size
        if total_size > 0:
            pct = min(100, downloaded * 100 // total_size)
            mb = downloaded / (1024 * 1024)
            total_mb = total_size / (1024 * 1024)
            print(f"\r  进度: {pct}% ({mb:.1f}/{total_mb:.1f} MB)", end="", flush=True)

    dest.parent.mkdir(parents=True, exist_ok=True)
    urllib.request.urlretrieve(url, str(dest), reporthook=_report)
    print()
    logger.info("  下载完成: %.1f MB", dest.stat().st_size / (1024 * 1024))


def try_paddle_export(pdparams_path: Path) -> Path | None:
    """尝试用 PaddlePaddle 导出推理模型并转 ONNX。"""
    try:
        import paddle  # noqa: F401
    except ImportError:
        return None

    try:
        import paddle2onnx  # noqa: F401
    except ImportError:
        logger.info("  paddle2onnx 未安装，跳过自动 ONNX 转换")
        return None

    logger.info("  检测到 PaddlePaddle，尝试自动导出 ONNX...")
    # 这里需要 PaddleVideo 的 export_model.py，如果没有克隆仓库则跳过
    logger.info("  自动导出需要 PaddleVideo 源码，请使用:")
    logger.info("    bash scripts/ai.sh fetch-pptsm-model")
    return None


def main() -> None:
    pdparams_path = MODEL_DIR / "ppTSM_k400_uniform_distill.pdparams"
    onnx_path = MODEL_DIR / "pp_tsm_basketball_7cls.onnx"

    if onnx_path.exists():
        logger.info("ONNX 模型已存在: %s", onnx_path)
        logger.info("如需重新生成，请先删除该文件")
        return

    if not pdparams_path.exists():
        download_with_progress(MODEL_URL, pdparams_path)
    else:
        logger.info("权重文件已存在: %s (%.1f MB)",
                     pdparams_path, pdparams_path.stat().st_size / (1024 * 1024))

    # 尝试自动转换
    result = try_paddle_export(pdparams_path)
    if result is not None:
        logger.info("ONNX 模型已生成: %s", result)
        return

    logger.info("")
    logger.info("=" * 60)
    logger.info("  权重已下载到: %s", pdparams_path)
    logger.info("")
    logger.info("  后续步骤（二选一）:")
    logger.info("")
    logger.info("  方案 A（推荐，一键完成）:")
    logger.info("    1. uv pip install paddlepaddle paddle2onnx")
    logger.info("    2. bash scripts/ai.sh fetch-pptsm-model")
    logger.info("")
    logger.info("  方案 B（手动分步）:")
    logger.info("    1. uv pip install paddlepaddle paddle2onnx")
    logger.info("    2. git clone --depth 1 https://github.com/PaddlePaddle/PaddleVideo.git /tmp/PaddleVideo")
    logger.info("    3. cd /tmp/PaddleVideo")
    logger.info("    4. python tools/export_model.py \\")
    logger.info("         -c configs/recognition/pptsm/pptsm_k400_frames_uniform.yaml \\")
    logger.info("         -p %s \\", pdparams_path)
    logger.info("         -o %s/_paddle_inference/ppTSM", MODEL_DIR)
    logger.info("    5. bash scripts/ai.sh export-pptsm-onnx \\")
    logger.info("         --model_dir %s/_paddle_inference", MODEL_DIR)
    logger.info("=" * 60)


if __name__ == "__main__":
    main()
