"""ReID 运行时自检。

支持两类检查：
1. requirements：校验 requirements.txt 里精确锁定的依赖是否与当前虚拟环境一致。
2. pose：校验 MediaPipe Pose 是否可成功初始化。
"""

from __future__ import annotations

import argparse
import importlib
import json
import os
import sys
from dataclasses import dataclass
from importlib import metadata
from pathlib import Path


SERVICE_ROOT = Path(__file__).resolve().parents[1]
if str(SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVICE_ROOT))


@dataclass(frozen=True)
class ExactRequirement:
    """requirements.txt 中的精确版本锁。"""

    name: str
    version: str


def _normalize_dist_name(name: str) -> str:
    return name.strip().lower().replace("_", "-")


def parse_exact_requirements(requirements_text: str) -> list[ExactRequirement]:
    """解析 requirements.txt 中形如 package==1.2.3 的锁定项。"""

    pins: list[ExactRequirement] = []
    for raw_line in requirements_text.splitlines():
        line = raw_line.strip().lstrip("\ufeff")
        if not line or line.startswith("#") or "==" not in line:
            continue
        if line.startswith("-") or " @" in line:
            continue
        name, version = line.split("==", 1)
        pins.append(ExactRequirement(name=_normalize_dist_name(name), version=version.strip()))
    return pins


def collect_version_mismatches(requirements: list[ExactRequirement]) -> list[dict[str, str]]:
    """收集虚拟环境与 requirements.txt 不一致的依赖。"""

    mismatches: list[dict[str, str]] = []
    for requirement in requirements:
        try:
            installed = metadata.version(requirement.name)
        except metadata.PackageNotFoundError:
            mismatches.append(
                {
                    "name": requirement.name,
                    "expected": requirement.version,
                    "installed": "<missing>",
                }
            )
            continue

        if installed != requirement.version:
            mismatches.append(
                {
                    "name": requirement.name,
                    "expected": requirement.version,
                    "installed": installed,
                }
            )
    return mismatches


def collect_import_failures(module_names: list[str]) -> list[dict[str, str]]:
    """收集可选运行时依赖的导入失败信息。"""

    failures: list[dict[str, str]] = []
    for module_name in module_names:
        try:
            importlib.import_module(module_name)
        except Exception as exc:  # pragma: no cover - exercised via tests with mocked importlib
            failures.append(
                {
                    "module": module_name,
                    "error": f"{type(exc).__name__}: {exc}",
                }
            )
    return failures


def check_requirements(requirements_path: Path) -> int:
    """检查精确锁定依赖是否漂移。"""

    requirements = parse_exact_requirements(requirements_path.read_text(encoding="utf-8"))
    mismatches = collect_version_mismatches(requirements)
    payload = {
        "status": "ok" if not mismatches else "mismatch",
        "requirements": str(requirements_path),
        "exact_pins": len(requirements),
        "mismatches": mismatches,
    }
    print(json.dumps(payload, ensure_ascii=False))
    return 0 if not mismatches else 1


def check_joint_detector_runtime() -> int:
    """检查视频联合检测依赖是否可导入。"""

    from app.service_env import load_service_env

    load_service_env()
    api_key = os.getenv("ROBOFLOW_API_KEY", "").strip()
    if not api_key:
        payload = {"status": "skipped", "reason": "ROBOFLOW_API_KEY not set"}
        print(json.dumps(payload, ensure_ascii=False))
        return 0

    failures = collect_import_failures(["httpx", "cv2"])
    payload = {
        "status": "ok" if not failures else "missing_dependency",
        "modules": ["httpx", "cv2"],
        "failures": failures,
    }
    print(json.dumps(payload, ensure_ascii=False))
    return 0 if not failures else 1


def check_pose_runtime() -> int:
    """检查 MediaPipe Pose 是否能按当前服务配置初始化。"""

    import mediapipe as mp  # type: ignore[import-untyped]
    from google.protobuf import __version__ as protobuf_version

    from app.pose.analyzer import PoseAnalyzer

    analyzer = PoseAnalyzer(static_image_mode=True, model_complexity=1)
    analyzer.close()
    payload = {
        "status": "ok",
        "mediapipe": mp.__version__,
        "protobuf": protobuf_version,
    }
    print(json.dumps(payload, ensure_ascii=False))
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="ReID 运行时自检")
    subparsers = parser.add_subparsers(dest="command", required=True)

    requirements_parser = subparsers.add_parser("requirements", help="检查 requirements 漂移")
    requirements_parser.add_argument(
        "--requirements",
        default=str(SERVICE_ROOT / "requirements.txt"),
        help="requirements.txt 路径",
    )

    subparsers.add_parser("joint-detector", help="检查联合检测依赖")
    subparsers.add_parser("pose", help="检查 MediaPipe Pose 运行时")
    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    if args.command == "requirements":
        return check_requirements(Path(args.requirements))
    if args.command == "joint-detector":
        return check_joint_detector_runtime()
    if args.command == "pose":
        return check_pose_runtime()
    parser.error(f"unsupported command: {args.command}")
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
