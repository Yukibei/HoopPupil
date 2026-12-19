"""本地音乐库解析与选曲逻辑。"""

from __future__ import annotations

import hashlib
import os
from dataclasses import dataclass
from pathlib import Path

from app.clip.frames import cfg

_SERVICE_ROOT = Path(__file__).resolve().parents[2]
_REPO_ROOT = _SERVICE_ROOT.parent
_DEFAULT_LIBRARY_DIR = _REPO_ROOT / "music"
_PRESET_BGM_DIR = _SERVICE_ROOT / "static" / "bgm"
_AUDIO_EXTENSIONS = {".mp3", ".wav", ".aac", ".m4a", ".flac", ".ogg"}

_STYLE_HINTS: dict[str, tuple[str, ...]] = {
    "upbeat": ("upbeat", "dance", "energy", "fast", "sport", "jump"),
    "calm": ("calm", "soft", "slow", "piano", "light", "ambient"),
    "epic": ("epic", "hero", "cinema", "orchestra", "dramatic"),
    "electronic": ("electronic", "synth", "edm", "tech", "future"),
    "hiphop": ("hiphop", "hip-hop", "rap", "trap", "boom"),
}

# 工作室模式 BGM preset key 到现有 static/bgm/{style}.mp3 文件的映射。
# 当用户在工作室页面选择 preset_xxx 时,music_library 会用对应文件做混音。
# 设计原则:
#   - 复用现有曲库,零采购成本
#   - 命名按情绪/场景而非乐器,便于前后端约定
#   - 任意 preset 文件缺失时,resolve_bgm_track 返回 None,add_bgm 降级跳过
_PRESET_BGM_KEY_ALIASES: dict[str, str] = {
    "preset_pump_01": "upbeat",        # 燃·热血鼓点
    "preset_pump_02": "electronic",    # 燃·EDM 电子
    "preset_chill_01": "calm",         # 复盘·舒缓
    "preset_solo_01": "hiphop",        # 街头·个人秀
    "preset_short_01": "epic",         # 短视频·史诗向
}


@dataclass(frozen=True)
class MusicTrack:
    title: str
    path: Path
    source: str


def resolve_bgm_track(config: dict) -> MusicTrack | None:
    explicit = _resolve_explicit_track(config)
    if explicit is not None:
        return explicit

    # 工作室模式: bgm 字段直传 preset key,优先级最高
    preset_key = str(cfg(config, "bgm", default="") or "").strip().lower()
    if preset_key and preset_key != "none":
        preset = _resolve_preset_key(preset_key)
        if preset is not None:
            return preset

    style = str(cfg(config, "music_style", "musicStyle", default="upbeat") or "upbeat").lower()
    source = str(cfg(config, "music_source", "musicSource", default="library") or "library").lower()
    track_name = str(
        cfg(config, "music_track", "musicTrack", "library_track", "libraryTrack", default="") or ""
    ).strip()

    library_tracks = list_library_tracks(include_presets=False)
    all_tracks = list_library_tracks(include_presets=True)

    if track_name:
        matched = _find_by_name(all_tracks, track_name)
        if matched is not None:
            return matched

    if source in {"library", "ai"}:
        return _pick_track(library_tracks, style) or _pick_track(all_tracks, style)

    preset = _find_preset(style)
    if preset is not None:
        return preset
    return _pick_track(library_tracks, style)


def _resolve_preset_key(preset_key: str) -> MusicTrack | None:
    """解析工作室 BGM preset key,从 _PRESET_BGM_KEY_ALIASES 映射到具体文件。"""
    style = _PRESET_BGM_KEY_ALIASES.get(preset_key)
    if style is None:
        # 也允许直接传 style 名(如 'upbeat'),与旧路径兼容
        style = preset_key
    return _find_preset(style)


def list_library_tracks(*, include_presets: bool) -> list[MusicTrack]:
    directories = _music_directories(include_presets=include_presets)
    dedup: dict[Path, MusicTrack] = {}
    for directory, source in directories:
        if not directory.exists() or not directory.is_dir():
            continue
        for item in sorted(directory.iterdir()):
            if not item.is_file() or item.suffix.lower() not in _AUDIO_EXTENSIONS:
                continue
            dedup[item.resolve()] = MusicTrack(title=item.stem, path=item, source=source)
    return list(dedup.values())


def _music_directories(*, include_presets: bool) -> list[tuple[Path, str]]:
    directories: list[tuple[Path, str]] = []
    configured_dir = os.getenv("BALLSHOW_MUSIC_DIR", "").strip()
    if configured_dir:
        directories.append((Path(configured_dir), "env"))
    directories.append((_DEFAULT_LIBRARY_DIR, "library"))
    if include_presets:
        directories.append((_PRESET_BGM_DIR, "preset"))
    return directories


def _resolve_explicit_track(config: dict) -> MusicTrack | None:
    raw_path = cfg(config, "bgm_path", "bgmPath")
    if raw_path is None:
        return None
    path = Path(str(raw_path)).expanduser()
    if path.exists() and path.is_file():
        return MusicTrack(title=path.stem, path=path, source="explicit")
    return None


def _find_by_name(tracks: list[MusicTrack], name: str) -> MusicTrack | None:
    normalized = name.strip().lower()
    if not normalized:
        return None

    exact = [
        track for track in tracks
        if track.path.name.lower() == normalized or track.title.lower() == normalized
    ]
    if exact:
        return exact[0]

    fuzzy = [track for track in tracks if normalized in track.path.name.lower() or normalized in track.title.lower()]
    return fuzzy[0] if fuzzy else None


def _find_preset(style: str) -> MusicTrack | None:
    preset_path = _PRESET_BGM_DIR / f"{style}.mp3"
    if not preset_path.exists():
        return None
    return MusicTrack(title=preset_path.stem, path=preset_path, source="preset")


def _pick_track(tracks: list[MusicTrack], style: str) -> MusicTrack | None:
    if not tracks:
        return None

    hints = _STYLE_HINTS.get(style, ())
    candidates = [
        track for track in tracks
        if any(token in track.title.lower() or token in track.path.name.lower() for token in hints)
    ]
    pool = candidates or tracks
    index_seed = hashlib.sha1(style.encode("utf-8")).hexdigest()
    index = int(index_seed[:8], 16) % len(pool)
    return pool[index]
