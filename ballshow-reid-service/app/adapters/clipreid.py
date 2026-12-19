from __future__ import annotations

import sys
from pathlib import Path
from typing import Sequence

import numpy as np
import torch
import torchvision.transforms as T
from PIL import Image

from app.adapters.base import BaseReIDAdapter
from app.config import ModelSettings


class ClipReIDAdapter(BaseReIDAdapter):
    def __init__(self, settings: ModelSettings):
        self.settings = settings
        self.device = torch.device(
            settings.device if torch.cuda.is_available() and not settings.device.startswith("cpu") else "cpu"
        )
        self._prepare_repo_imports(settings.repo_root)

        from config import cfg as repo_cfg  # type: ignore
        from model.make_model_clipreid import make_model  # type: ignore

        cfg = repo_cfg.clone()
        with open(settings.config_file, "r", encoding="utf-8") as handle:
            loaded_cfg = cfg.load_cfg(handle)
        cfg.merge_from_other_cfg(loaded_cfg)
        if settings.extra_opts:
            cfg.merge_from_list(settings.extra_opts)
        cfg.freeze()

        self.cfg = cfg
        self.transform = T.Compose(
            [
                T.Resize(cfg.INPUT.SIZE_TEST),
                T.ToTensor(),
                T.Normalize(mean=cfg.INPUT.PIXEL_MEAN, std=cfg.INPUT.PIXEL_STD),
            ]
        )

        state_dict = torch.load(str(settings.checkpoint), map_location="cpu")
        if "state_dict" in state_dict:
            state_dict = state_dict["state_dict"]

        num_classes = settings.num_classes or _infer_num_classes(state_dict)
        camera_num = settings.camera_num or _infer_camera_num(state_dict, cfg)
        view_num = settings.view_num

        self.model = make_model(
            cfg,
            num_class=num_classes,
            camera_num=camera_num,
            view_num=view_num,
        )
        self.model.load_param(str(settings.checkpoint))
        self.model.to(self.device)
        self.model.eval()

    @property
    def model_name(self) -> str:
        return "clipreid"

    def extract_features(self, images: Sequence[Image.Image]) -> np.ndarray:
        if not images:
            return np.empty((0, 0), dtype=np.float32)

        batch = torch.stack([self.transform(image) for image in images], dim=0).to(self.device)

        cam_label = None
        view_label = None
        if getattr(self.cfg.MODEL, "SIE_CAMERA", False):
            cam_label = torch.full(
                (len(images),),
                self.settings.query_camid,
                dtype=torch.long,
                device=self.device,
            )
        if getattr(self.cfg.MODEL, "SIE_VIEW", False):
            view_label = torch.full(
                (len(images),),
                self.settings.query_viewid,
                dtype=torch.long,
                device=self.device,
            )

        with torch.no_grad():
            feats = self.model(batch, cam_label=cam_label, view_label=view_label)
            feats = torch.nn.functional.normalize(feats, dim=1, p=2)
        return feats.detach().cpu().numpy().astype(np.float32)

    @staticmethod
    def _prepare_repo_imports(repo_root: Path) -> None:
        repo_root = Path(repo_root)
        if not repo_root.exists():
            raise FileNotFoundError(f"CLIP-ReID repo not found: {repo_root}")
        repo_root_str = str(repo_root)
        if repo_root_str not in sys.path:
            sys.path.insert(0, repo_root_str)


def _infer_num_classes(state_dict: dict[str, torch.Tensor]) -> int:
    for key in ("classifier.weight", "module.classifier.weight"):
        if key in state_dict:
            return int(state_dict[key].shape[0])
    return 1


def _infer_camera_num(state_dict: dict[str, torch.Tensor], cfg) -> int:
    if not getattr(cfg.MODEL, "SIE_CAMERA", False):
        return 0
    for key in ("cv_embed", "module.cv_embed"):
        if key in state_dict:
            return int(state_dict[key].shape[0])
    return 0
