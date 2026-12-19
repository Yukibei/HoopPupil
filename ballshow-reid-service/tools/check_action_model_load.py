"""检查动作模型是否可被 ONNX Runtime 正常加载。"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

SERVICE_ROOT = Path(__file__).resolve().parents[1]
if str(SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVICE_ROOT))

from app.action.onnx_predictor import ONNXActionPredictor, resolve_model_path


def main() -> int:
    model_path = resolve_model_path(
        service_root=SERVICE_ROOT,
        env_value=os.getenv("ACTION_MODEL_PATH", ""),
    )
    if model_path is None:
        raise SystemExit("action model not found")

    predictor = ONNXActionPredictor(model_path=model_path, device="cpu")
    payload = {
        "model_path": str(model_path),
        "providers": predictor._session.get_providers(),
        "input_name": predictor._input_name,
        "output_name": predictor._output_name,
        "output_classes": predictor._num_classes,
        "method": "pptsm_7plus1",
    }
    print(json.dumps(payload, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
