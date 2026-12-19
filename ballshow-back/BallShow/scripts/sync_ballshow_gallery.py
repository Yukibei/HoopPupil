from __future__ import annotations

import argparse
import os
import re
import shutil
from dataclasses import dataclass
from pathlib import Path

import pymysql
from PIL import Image


PID_PATTERN = re.compile(r"([-\d]+)_c(\d)")
PLACEHOLDER_PLAYER_OFFSET = 1_000_000
DEFAULT_SOURCE = "ballshow_sync"
DEFAULT_IMG_TYPE = "gallery"
DEFAULT_REMARK = "Auto-synced from BallShow bounding_box_test"


@dataclass
class GalleryItem:
    filename: str
    pid: int
    src_path: Path
    dst_path: Path
    img_url: str
    file_size: int
    width: int
    height: int

    @property
    def placeholder_player_id(self) -> int:
        return PLACEHOLDER_PLAYER_OFFSET + self.pid


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Sync BallShow gallery to bball_gallery")
    parser.add_argument(
        "--gallery-dir",
        default=r"D:\2026\A11\TransReID-jike\TransReID-jike\data\BallShow\bounding_box_test",
        help="BallShow bounding_box_test directory",
    )
    parser.add_argument(
        "--upload-root",
        default=r"D:\ballshow\uploadPath",
        help="Backend file upload root mapped to /profile",
    )
    parser.add_argument("--db-host", default="127.0.0.1")
    parser.add_argument("--db-port", type=int, default=3306)
    parser.add_argument("--db-user", default="root")
    parser.add_argument("--db-password", default="root")
    parser.add_argument("--db-name", default="ballshow")
    parser.add_argument(
        "--copy-only-missing",
        action="store_true",
        help="Copy files only when the destination file is missing",
    )
    return parser.parse_args()


def build_gallery_items(gallery_dir: Path, upload_root: Path, copy_only_missing: bool) -> list[GalleryItem]:
    dst_root = upload_root / "reid" / "gallery"
    dst_root.mkdir(parents=True, exist_ok=True)

    items: list[GalleryItem] = []
    for src_path in sorted(gallery_dir.iterdir()):
        if not src_path.is_file():
            continue
        if src_path.suffix.lower() not in {".jpg", ".jpeg", ".png"}:
            continue
        match = PID_PATTERN.search(src_path.name)
        if match is None:
            continue
        pid = int(match.group(1))
        if pid == -1:
            continue

        dst_path = dst_root / src_path.name
        if not dst_path.exists() or not copy_only_missing:
            shutil.copy2(src_path, dst_path)

        with Image.open(src_path) as image:
            width, height = image.size

        items.append(
            GalleryItem(
                filename=src_path.name,
                pid=pid,
                src_path=src_path,
                dst_path=dst_path,
                img_url=f"/profile/reid/gallery/{src_path.name}",
                file_size=src_path.stat().st_size,
                width=width,
                height=height,
            )
        )
    return items


def sync_placeholder_players(cursor, player_ids: set[int]) -> int:
    if not player_ids:
        return 0

    cursor.execute(
        """
        SELECT player_id
        FROM bball_player
        WHERE player_id IN (%s)
        """
        % ",".join(["%s"] * len(player_ids)),
        tuple(sorted(player_ids)),
    )
    existing_ids = {row[0] for row in cursor.fetchall()}

    rows = []
    for player_id in sorted(player_ids - existing_ids):
        pid = player_id - PLACEHOLDER_PLAYER_OFFSET
        rows.append(
            (
                player_id,
                f"BallShow-PID-{pid:04d}",
                None,
                "",
                "UNK",
                None,
                None,
                "",
                None,
                "0",
                "Auto-generated placeholder player for ReID dataset",
                "system",
            )
        )

    if rows:
        cursor.executemany(
            """
            INSERT INTO bball_player
            (
                player_id, player_name, team_id, jersey_number, position,
                height, weight, avatar_url, reid_feature, status, remark, create_by
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            rows,
        )
    return len(rows)


def sync_gallery_rows(cursor, items: list[GalleryItem]) -> tuple[int, int]:
    cursor.execute(
        """
        SELECT img_id, img_label
        FROM bball_gallery
        WHERE source = %s
        """,
        (DEFAULT_SOURCE,),
    )
    existing_map = {row[1]: row[0] for row in cursor.fetchall()}

    inserted = 0
    updated = 0
    for item in items:
        params = (
            item.placeholder_player_id,
            item.img_url,
            item.filename,
            DEFAULT_IMG_TYPE,
            DEFAULT_SOURCE,
            item.file_size,
            item.width,
            item.height,
            DEFAULT_REMARK,
        )
        if item.filename in existing_map:
            cursor.execute(
                """
                UPDATE bball_gallery
                SET player_id = %s,
                    img_url = %s,
                    img_label = %s,
                    img_type = %s,
                    source = %s,
                    file_size = %s,
                    img_width = %s,
                    img_height = %s,
                    remark = %s,
                    del_flag = '0',
                    update_by = 'system',
                    update_time = NOW()
                WHERE img_id = %s
                """,
                params + (existing_map[item.filename],),
            )
            updated += 1
        else:
            cursor.execute(
                """
                INSERT INTO bball_gallery
                (
                    player_id, img_url, img_label, img_type, source,
                    file_size, img_width, img_height, remark, create_by, del_flag
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'system', '0')
                """,
                params,
            )
            inserted += 1
    return inserted, updated


def main() -> None:
    args = parse_args()
    gallery_dir = Path(args.gallery_dir)
    upload_root = Path(args.upload_root)

    if not gallery_dir.exists():
        raise FileNotFoundError(f"Gallery dir not found: {gallery_dir}")

    items = build_gallery_items(gallery_dir, upload_root, args.copy_only_missing)
    if not items:
        raise RuntimeError(f"No gallery images found in {gallery_dir}")

    conn = pymysql.connect(
        host=args.db_host,
        port=args.db_port,
        user=args.db_user,
        password=args.db_password,
        database=args.db_name,
        charset="utf8mb4",
        autocommit=False,
    )
    try:
        with conn.cursor() as cursor:
            placeholder_count = sync_placeholder_players(
                cursor, {item.placeholder_player_id for item in items}
            )
            inserted, updated = sync_gallery_rows(cursor, items)
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    print(
        f"Synced {len(items)} gallery files "
        f"(inserted={inserted}, updated={updated}, placeholder_players={placeholder_count})"
    )


if __name__ == "__main__":
    main()
