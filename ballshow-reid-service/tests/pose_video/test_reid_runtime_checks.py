"""ReID 运行时守卫测试。"""

from __future__ import annotations

import importlib.util
import sys
import unittest
from pathlib import Path


MODULE_PATH = (
    Path(__file__).resolve().parents[2] / "tools" / "check_reid_runtime.py"
)
SPEC = importlib.util.spec_from_file_location("check_reid_runtime", MODULE_PATH)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError(f"Failed to load module from {MODULE_PATH}")
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)

ExactRequirement = MODULE.ExactRequirement
collect_import_failures = MODULE.collect_import_failures
collect_version_mismatches = MODULE.collect_version_mismatches
parse_exact_requirements = MODULE.parse_exact_requirements


class RuntimeChecksTest(unittest.TestCase):
    """运行时守卫应能识别依赖漂移。"""

    def test_parse_exact_requirements_ignores_non_exact_lines(self) -> None:
        content = """
        fastapi==0.135.1
        onnxruntime-gpu>=1.17.0
        # comment
        torch==2.10.0+cu128
        """
        requirements = parse_exact_requirements(content)
        self.assertEqual(
            requirements,
            [
                ExactRequirement(name="fastapi", version="0.135.1"),
                ExactRequirement(name="torch", version="2.10.0+cu128"),
            ],
        )

    def test_collect_version_mismatches_reports_wrong_version(self) -> None:
        original_version = MODULE.metadata.version

        def fake_version(name: str) -> str:
            if name == "protobuf":
                return "7.34.1"
            return "0.0.0"

        MODULE.metadata.version = fake_version
        try:
            mismatches = collect_version_mismatches(
                [ExactRequirement(name="protobuf", version="4.25.8")]
            )
        finally:
            MODULE.metadata.version = original_version

        self.assertEqual(
            mismatches,
            [{"name": "protobuf", "expected": "4.25.8", "installed": "7.34.1"}],
        )

    def test_collect_import_failures_reports_missing_module(self) -> None:
        original_import_module = MODULE.importlib.import_module

        def fake_import_module(name: str):
            if name == "inference":
                raise ModuleNotFoundError("No module named 'inference'")
            return object()

        MODULE.importlib.import_module = fake_import_module
        try:
            failures = collect_import_failures(["inference", "fastapi"])
        finally:
            MODULE.importlib.import_module = original_import_module

        self.assertEqual(
            failures,
            [{"module": "inference", "error": "ModuleNotFoundError: No module named 'inference'"}],
        )


if __name__ == "__main__":
    unittest.main()
