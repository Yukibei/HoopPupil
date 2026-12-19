from __future__ import annotations

import io
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

from PIL import Image

from app.reid.runtime.variant_selector import STARTUP_FALLBACK_VARIANT, SUPPORTED_RUNTIME_VARIANTS


@dataclass(frozen=True)
class VariantScenario:
    name: str
    request_override: str

    @property
    def config_name(self) -> str:
        return f"{self.name}-config.yml"

    @property
    def checkpoint_name(self) -> str:
        return f"{self.name}-model.pth"


def _request_override(name: str) -> str:
    for variant in SUPPORTED_RUNTIME_VARIANTS:
        if variant != name:
            return variant
    return name


SCENARIOS = tuple(VariantScenario(name, _request_override(name)) for name in SUPPORTED_RUNTIME_VARIANTS)


def assert_true(condition: bool, message: str) -> None:
    if not condition:
        raise AssertionError(message)


def build_png_bytes(color: tuple[int, int, int] = (32, 96, 192)) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (8, 8), color).save(buffer, format="PNG")
    return buffer.getvalue()


def with_runtime_assets(
    callback: Callable[[Path, dict[str, Path]], None],
    *,
    include_allowed_extensions: bool = False,
) -> None:
    with tempfile.TemporaryDirectory() as tmpdir:
        root = Path(tmpdir)
        repo_root = root / "repo"
        gallery_root = root / "gallery"
        repo_root.mkdir()
        gallery_root.mkdir()
        variant_files = {
            scenario.name: {"config": root / scenario.config_name, "checkpoint": root / scenario.checkpoint_name}
            for scenario in SCENARIOS
        }
        for files in variant_files.values():
            files["config"].write_text("artifact\n", encoding="utf-8")
            files["checkpoint"].write_text("artifact\n", encoding="utf-8")
        manifest_lines = ["variants:"]
        for scenario in SCENARIOS:
            manifest_lines.extend(
                [f"  {scenario.name}:", f"    config_file: {variant_files[scenario.name]['config']}", f"    checkpoint: {variant_files[scenario.name]['checkpoint']}"]
            )
        manifest_path = root / "reid-variants.yml"
        manifest_path.write_text("\n".join([*manifest_lines, ""]), encoding="utf-8")
        config_paths: dict[str, Path] = {}
        for scenario in SCENARIOS:
            lines = [
                "service:",
                "  host: 127.0.0.1",
                "  port: 8100",
                "model:",
                "  type: transreid",
                f"  variant: {scenario.name}",
                f"  fallback_variant: {STARTUP_FALLBACK_VARIANT}",
                f"  manifest_file: {manifest_path}",
                f"  repo_root: {repo_root}",
                f"  config_file: {root / 'inline-config.yml'}",
                f"  checkpoint: {root / 'inline-model.pth'}",
                "gallery:",
                f"  image_dir: {gallery_root}",
                f"  index_file: {root / 'gallery.npy'}",
                f"  meta_file: {root / 'gallery.json'}",
                "",
            ]
            if include_allowed_extensions:
                lines[3:3] = ["  allowed_extensions:", "    - .png"]
            config_path = root / f"service.{scenario.name}.yml"
            config_path.write_text("\n".join(lines), encoding="utf-8")
            config_paths[scenario.name] = config_path
        callback(manifest_path, config_paths)
