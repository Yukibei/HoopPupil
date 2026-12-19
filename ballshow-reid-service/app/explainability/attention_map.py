from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import cv2
import numpy as np
import torch
from PIL import Image

from app.adapters.transreid import TransReIDAdapter


@dataclass(frozen=True)
class RegionScore:
    name: str
    attention_score: float


@dataclass(frozen=True)
class AttentionArtifacts:
    overlay_bgr: np.ndarray
    attention_map: np.ndarray
    top_regions: list[RegionScore]
    method: str
    patch_rows: int
    patch_cols: int


class AttentionMapGenerator:
    """Generate attention overlays from the TransReID ViT backbone."""

    def __init__(self, adapter: TransReIDAdapter):
        self._adapter = adapter
        self._hooks: list[torch.utils.hooks.RemovableHandle] = []
        self._attention_weights: list[torch.Tensor] = []

    def generate(
        self,
        image: Image.Image,
        method: str = "rollout",
        layer: int = -1,
        head: Optional[int] = None,
        alpha: float = 0.45,
    ) -> AttentionArtifacts:
        image_tensor = self._adapter.transform(image).unsqueeze(0).to(self._adapter.device)
        original_rgb = np.array(image.convert("RGB"))

        self._register_hooks()
        try:
            with torch.no_grad():
                cam_label, view_label = self._build_labels(batch_size=1)
                _ = self._adapter.model(image_tensor, cam_label=cam_label, view_label=view_label)
        finally:
            self._remove_hooks()

        if not self._attention_weights:
            raise RuntimeError("No attention weights were captured from TransReID blocks.")

        if method == "rollout":
            attn_map = self._attention_rollout(head=head)
        elif method == "last_layer":
            attn_map = self._single_layer_attention(layer=-1, head=head)
        elif method == "specific_layer":
            attn_map = self._single_layer_attention(layer=layer, head=head)
        else:
            raise ValueError(f"Unsupported attention method: {method}")

        overlay_bgr = self._create_overlay(attn_map, original_rgb, alpha=alpha)
        top_regions = self._analyze_regions(attn_map)
        patch_rows, patch_cols = attn_map.shape
        return AttentionArtifacts(
            overlay_bgr=overlay_bgr,
            attention_map=attn_map,
            top_regions=top_regions,
            method=method,
            patch_rows=patch_rows,
            patch_cols=patch_cols,
        )

    def _register_hooks(self) -> None:
        self._attention_weights = []
        self._hooks = []
        blocks = getattr(self._adapter.model.base, "blocks", None)
        if blocks is None:
            raise RuntimeError("Current model does not expose ViT blocks for attention visualization.")
        for block in blocks:
            hook = block.attn.register_forward_hook(self._hook_attention)
            self._hooks.append(hook)

    def _hook_attention(self, module: torch.nn.Module, _inputs: tuple[object, ...], _output: object) -> None:
        attn_weights = getattr(module, "last_attn_weights", None)
        if isinstance(attn_weights, torch.Tensor):
            self._attention_weights.append(attn_weights.detach().cpu())

    def _remove_hooks(self) -> None:
        for hook in self._hooks:
            hook.remove()
        self._hooks = []

    def _build_labels(self, batch_size: int) -> tuple[Optional[torch.Tensor], Optional[torch.Tensor]]:
        cam_label: Optional[torch.Tensor] = None
        view_label: Optional[torch.Tensor] = None
        if self._adapter.cfg.MODEL.SIE_CAMERA:
            cam_label = torch.full(
                (batch_size,),
                self._adapter.settings.query_camid,
                dtype=torch.long,
                device=self._adapter.device,
            )
        if self._adapter.cfg.MODEL.SIE_VIEW:
            view_label = torch.full(
                (batch_size,),
                self._adapter.settings.query_viewid,
                dtype=torch.long,
                device=self._adapter.device,
            )
        return cam_label, view_label

    def _attention_rollout(self, head: Optional[int]) -> np.ndarray:
        rollout: Optional[torch.Tensor] = None
        for layer_weights in self._attention_weights:
            attn_map = self._select_head(layer_weights, head=head)
            identity = torch.eye(attn_map.size(0))
            attn_map = attn_map + identity
            attn_map = attn_map / attn_map.sum(dim=-1, keepdim=True)
            rollout = attn_map if rollout is None else rollout @ attn_map
        assert rollout is not None
        return self._tokens_to_grid(rollout[0, 1:])

    def _single_layer_attention(self, layer: int, head: Optional[int]) -> np.ndarray:
        selected = self._select_head(self._attention_weights[layer], head=head)
        return self._tokens_to_grid(selected[0, 1:])

    def _select_head(self, layer_weights: torch.Tensor, head: Optional[int]) -> torch.Tensor:
        if head is None:
            return layer_weights[0].mean(dim=0)
        if head < 0 or head >= layer_weights.shape[1]:
            raise ValueError(f"Head index {head} out of range for {layer_weights.shape[1]} heads.")
        return layer_weights[0, head]

    def _tokens_to_grid(self, cls_attention: torch.Tensor) -> np.ndarray:
        normalized = cls_attention - cls_attention.min()
        normalized = normalized / (normalized.max() + 1e-8)
        rows, cols = self._patch_grid()
        if rows * cols != normalized.numel():
            raise RuntimeError(
                f"Patch grid mismatch: expected {rows}x{cols}, got {normalized.numel()} tokens."
            )
        return normalized.numpy().reshape(rows, cols)

    def _patch_grid(self) -> tuple[int, int]:
        patch_embed = getattr(self._adapter.model.base, "patch_embed", None)
        rows = getattr(patch_embed, "num_y", None)
        cols = getattr(patch_embed, "num_x", None)
        if isinstance(rows, int) and isinstance(cols, int) and rows > 0 and cols > 0:
            return rows, cols
        num_patches = int(getattr(patch_embed, "num_patches"))
        rows = int(num_patches ** 0.5)
        while rows > 1 and num_patches % rows != 0:
            rows -= 1
        return rows, num_patches // rows

    def _create_overlay(self, attn_map: np.ndarray, original_rgb: np.ndarray, alpha: float) -> np.ndarray:
        original_bgr = cv2.cvtColor(original_rgb, cv2.COLOR_RGB2BGR)
        height, width = original_bgr.shape[:2]
        resized = cv2.resize(attn_map, (width, height), interpolation=cv2.INTER_CUBIC)
        heatmap = cv2.applyColorMap((resized * 255).astype(np.uint8), cv2.COLORMAP_JET)
        return cv2.addWeighted(original_bgr, 1 - alpha, heatmap, alpha, 0)

    def _analyze_regions(self, attn_map: np.ndarray) -> list[RegionScore]:
        height = attn_map.shape[0]
        ranges = [
            ("头部", 0.00, 0.15),
            ("上身/肩臂", 0.15, 0.40),
            ("躯干/腰部", 0.40, 0.60),
            ("下身/腿部", 0.60, 0.85),
            ("脚部/鞋履", 0.85, 1.00),
        ]
        scores: list[RegionScore] = []
        for name, start_ratio, end_ratio in ranges:
            start = int(height * start_ratio)
            end = max(start + 1, int(height * end_ratio))
            scores.append(
                RegionScore(
                    name=name,
                    attention_score=float(attn_map[start:end, :].mean()),
                )
            )
        return sorted(scores, key=lambda item: item.attention_score, reverse=True)[:3]


def save_heatmap(heatmap_bgr: np.ndarray, output_path: str | Path, label_text: str = "Attention Map") -> Path:
    output = Path(output_path)
    output.parent.mkdir(parents=True, exist_ok=True)
    rendered = heatmap_bgr.copy()
    cv2.putText(
        rendered,
        label_text,
        (12, 28),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (255, 255, 255),
        2,
        cv2.LINE_AA,
    )
    cv2.imwrite(str(output), rendered)
    return output
