"""P4: 可视化绘制。

在帧上绘制: 检测框 + person_id + ReID 恢复事件标记。
"""
from __future__ import annotations

import cv2
import numpy as np

from app.demo.tracker import Track

# 10 种区分色 (BGR)
COLORS = [
    (230, 159, 0), (86, 180, 233), (0, 158, 115),
    (240, 228, 66), (0, 114, 178), (213, 94, 0),
    (204, 121, 167), (0, 0, 0), (100, 100, 255),
    (255, 100, 100),
]


def draw_tracks(frame: np.ndarray,
                tracks: list[Track],
                track_to_person: dict[int, int],
                recovery_track_ids: set[int] | None = None
                ) -> np.ndarray:
    """在帧上绘制跟踪框和身份标签。"""
    out = frame.copy()
    recovery_track_ids = recovery_track_ids or set()

    for t in tracks:
        pid = track_to_person.get(t.track_id, -1)
        color = COLORS[pid % len(COLORS)] if pid >= 0 else (128, 128, 128)
        x1, y1, x2, y2 = int(t.x1), int(t.y1), int(t.x2), int(t.y2)

        thickness = 3 if t.track_id in recovery_track_ids else 2
        cv2.rectangle(out, (x1, y1), (x2, y2), color, thickness)

        label = f"P{pid}"
        if t.track_id in recovery_track_ids:
            label += " REID-RECOVERED"

        font_scale = 0.6
        (tw, th), _ = cv2.getTextSize(
            label, cv2.FONT_HERSHEY_SIMPLEX, font_scale, 2)

        # 恢复事件用高亮底色
        if t.track_id in recovery_track_ids:
            bg_color = (0, 0, 220)  # 红底，醒目
        else:
            bg_color = color

        cv2.rectangle(out, (x1, y1 - th - 8), (x1 + tw + 4, y1),
                      bg_color, -1)
        cv2.putText(out, label, (x1 + 2, y1 - 4),
                    cv2.FONT_HERSHEY_SIMPLEX, font_scale,
                    (255, 255, 255), 2)

    return out
