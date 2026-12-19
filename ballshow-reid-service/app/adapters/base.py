from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Sequence

import numpy as np
from PIL import Image


class BaseReIDAdapter(ABC):
    @property
    @abstractmethod
    def model_name(self) -> str:
        raise NotImplementedError

    @abstractmethod
    def extract_features(self, images: Sequence[Image.Image]) -> np.ndarray:
        raise NotImplementedError
