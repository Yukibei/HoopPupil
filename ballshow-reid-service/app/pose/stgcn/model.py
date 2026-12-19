"""Checkpoint-compatible ST-GCN model for COCO-17 skeleton input."""

from __future__ import annotations

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

COCO_INWARD_EDGES = [
    (15, 13), (13, 11), (16, 14), (14, 12),
    (11, 5), (12, 6), (9, 7), (7, 5),
    (10, 8), (8, 6), (5, 0), (6, 0),
    (1, 0), (3, 1), (2, 0), (4, 2),
]


def _edge2mat(edges: list[tuple[int, int]], num_node: int) -> np.ndarray:
    adjacency = np.zeros((num_node, num_node), dtype=np.float32)
    for source, target in edges:
        adjacency[target, source] = 1
    return adjacency


def _normalize_digraph(adjacency: np.ndarray) -> np.ndarray:
    degree = np.sum(adjacency, axis=0)
    normalized = np.zeros((adjacency.shape[1], adjacency.shape[1]), dtype=np.float32)
    for index, value in enumerate(degree):
        if value > 0:
            normalized[index, index] = value ** (-1)
    return np.dot(adjacency, normalized)


class Graph:
    """COCO-17 graph from the official MMAction2 ST-GCN configuration."""

    def __init__(self) -> None:
        self.num_node = 17
        self.center = 0
        self.self_link = [(index, index) for index in range(self.num_node)]
        self.inward = COCO_INWARD_EDGES
        self.outward = [(target, source) for source, target in self.inward]
        self.A = self._build_spatial_adjacency()

    def _build_spatial_adjacency(self) -> np.ndarray:
        identity = _edge2mat(self.self_link, self.num_node)
        inward = _normalize_digraph(_edge2mat(self.inward, self.num_node))
        outward = _normalize_digraph(_edge2mat(self.outward, self.num_node))
        return np.stack((identity, inward, outward)).astype(np.float32)


class SpatialGraphConv(nn.Module):
    """Graph convolution used by ST-GCN."""

    def __init__(self, in_channels: int, out_channels: int, kernel_size: int) -> None:
        super().__init__()
        self.kernel_size = kernel_size
        self.conv = nn.Conv2d(in_channels, out_channels * kernel_size, kernel_size=1)

    def forward(self, x: torch.Tensor, adjacency: torch.Tensor) -> torch.Tensor:
        batch, _, frames, joints = x.shape
        x = self.conv(x)
        x = x.view(batch, self.kernel_size, -1, frames, joints)
        return torch.einsum("nkctv,kvw->nctw", x, adjacency)


class STGCNBlock(nn.Module):
    """ST-GCN block aligned to the official checkpoint layout."""

    def __init__(
        self,
        in_channels: int,
        out_channels: int,
        kernel_size: int,
        stride: int = 1,
        dropout: float = 0.5,
        residual: bool = True,
    ) -> None:
        super().__init__()
        self.gcn = SpatialGraphConv(in_channels, out_channels, kernel_size)
        self.tcn = nn.Sequential(
            nn.BatchNorm2d(out_channels),
            nn.ReLU(inplace=True),
            nn.Conv2d(out_channels, out_channels, kernel_size=(9, 1), stride=(stride, 1), padding=(4, 0)),
            nn.BatchNorm2d(out_channels),
            nn.Dropout(dropout, inplace=True),
        )
        self.relu = nn.ReLU(inplace=True)

        if not residual:
            self.residual = None
        elif in_channels == out_channels and stride == 1:
            self.residual = nn.Identity()
        else:
            self.residual = nn.Sequential(
                nn.Conv2d(in_channels, out_channels, kernel_size=1, stride=(stride, 1)),
                nn.BatchNorm2d(out_channels),
            )

    def forward(self, x: torch.Tensor, adjacency: torch.Tensor) -> torch.Tensor:
        residual = 0 if self.residual is None else self.residual(x)
        x = self.tcn(self.gcn(x, adjacency)) + residual
        return self.relu(x)


class STGCN(nn.Module):
    """ST-GCN model compatible with MMAction2 COCO-17 checkpoints."""

    def __init__(
        self,
        in_channels: int = 3,
        num_classes: int = 60,
        num_points: int = 17,
        dropout: float = 0.5,
        layout: str = "coco",
        edge_importance_weighting: bool = True,
    ) -> None:
        super().__init__()
        if layout != "coco":
            raise ValueError(f"Unsupported ST-GCN layout: {layout}")

        self.graph = Graph()
        adjacency = torch.tensor(self.graph.A, dtype=torch.float32)
        self.register_buffer("adjacency", adjacency)
        self.data_bn = nn.BatchNorm1d(in_channels * num_points)

        channels = [64, 64, 64, 64, 128, 128, 128, 256, 256, 256]
        strides = [1, 1, 1, 1, 2, 1, 1, 2, 1, 1]
        blocks = []
        current_channels = in_channels
        for index, (out_channels, stride) in enumerate(zip(channels, strides)):
            blocks.append(
                STGCNBlock(
                    in_channels=current_channels,
                    out_channels=out_channels,
                    kernel_size=adjacency.size(0),
                    stride=stride,
                    dropout=dropout,
                    residual=index != 0,
                )
            )
            current_channels = out_channels
        self.blocks = nn.ModuleList(blocks)
        self.edge_importance = nn.ParameterList(
            [nn.Parameter(torch.ones_like(self.adjacency)) for _ in self.blocks]
        ) if edge_importance_weighting else [1.0] * len(self.blocks)
        self.fcn = nn.Conv2d(channels[-1], num_classes, kernel_size=1)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        batch, channels, frames, joints = x.shape
        x = x.reshape(batch, channels * joints, frames)
        x = self.data_bn(x)
        x = x.reshape(batch, channels, frames, joints)

        for block, importance in zip(self.blocks, self.edge_importance):
            x = block(x, self.adjacency * importance)

        x = F.avg_pool2d(x, x.size()[2:])
        x = self.fcn(x)
        return x.reshape(batch, -1)
