"""BGM 配乐与字幕硬烧处理。"""

from __future__ import annotations

import logging
import os
import tempfile
from pathlib import Path

from app.clip.frames import cfg, escape_filter_path, has_audio_stream, run_ffmpeg, video_meta
from app.clip.music_library import resolve_bgm_track
from app.clip.subtitle_asr import SubtitleSegment, enhance_subtitle_segments, transcribe_subtitle_segments
from app.clip.volume import volume_ratio

logger = logging.getLogger(__name__)

_BGM_FREQ: dict[str, int] = {
    "upbeat": 660,
    "calm": 392,
    "epic": 523,
    "electronic": 784,
    "hiphop": 440,
}

_DEFAULT_SUBTITLE = "快攻反击|精彩防守轮转|传球创造空间|关键时刻终结"

_SUBTITLE_STYLES: dict[str, dict[str, str]] = {
    "modern": {
        "fontcolor": "white",
        "bordercolor": "black@0.85",
        "borderw": "2",
        "shadowcolor": "black@0.25",
        "shadowx": "1",
        "shadowy": "1",
    },
    "classic": {
        "fontcolor": "white",
        "box": "1",
        "boxcolor": "black@0.55",
        "boxborderw": "16",
        "borderw": "0",
        "shadowx": "0",
        "shadowy": "0",
    },
    "ktv": {
        "fontcolor": "yellow",
        "bordercolor": "blue@0.95",
        "borderw": "3",
        "shadowcolor": "black@0.35",
        "shadowx": "1",
        "shadowy": "1",
    },
}


def add_bgm(input_path: Path, output_path: Path, config: dict) -> Path:
    """给视频混入背景音乐。"""
    duration = video_meta(input_path)["duration"]
    orig_vol = volume_ratio(cfg(config, "original_volume", "originalVolume"), 0.3)
    bgm_vol = volume_ratio(cfg(config, "bgm_volume", "bgmVolume"), 0.7)
    bgm_input = _build_bgm_input(config, duration)
    bgm_filter = _build_bgm_filter(duration, bgm_vol)

    if has_audio_stream(input_path):
        run_ffmpeg([
            "ffmpeg",
            "-y",
            "-i",
            str(input_path),
            *bgm_input,
            "-filter_complex",
            (
                f"[0:a]volume={orig_vol:.2f},aresample=async=1:first_pts=0[src];"
                f"{bgm_filter}"
                "[src][bgm]amix=inputs=2:duration=first:dropout_transition=2[mix]"
            ),
            "-map",
            "0:v:0",
            "-map",
            "[mix]",
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-shortest",
            "-movflags",
            "+faststart",
            str(output_path),
        ])
    else:
        run_ffmpeg([
            "ffmpeg",
            "-y",
            "-i",
            str(input_path),
            *bgm_input,
            "-filter_complex",
            bgm_filter,
            "-map",
            "0:v:0",
            "-map",
            "[bgm]",
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-shortest",
            "-movflags",
            "+faststart",
            str(output_path),
        ])
    return output_path


def burn_subtitle(input_path: Path, output_path: Path, config: dict) -> Path:
    """生成 SRT 字幕并用 FFmpeg 硬烧到视频上。"""
    duration = video_meta(input_path)["duration"]
    font_size = int(cfg(config, "font_size", "fontSize", default=22) or 22)
    text = str(cfg(config, "subtitle_text", "subtitleText", default="") or "")
    phrases = [p.strip() for p in text.split("|") if p.strip()]
    segments = _resolve_subtitle_segments(input_path, duration, phrases, config)
    enhancement = enhance_subtitle_segments(segments, config)

    with tempfile.TemporaryDirectory(prefix="ballshow_subtitle_") as tmp:
        style_name = str(cfg(config, "subtitle_style", "subtitleStyle", default="modern") or "modern")
        font_file = _resolve_drawtext_fontfile()
        subtitle_filters = _build_subtitle_drawtext_filters(
            enhancement.segments,
            Path(tmp),
            style_name,
            font_size,
            font_file,
        )
        video_filter = ",".join(subtitle_filters)
        if enhancement.title_text:
            title_path = Path(tmp) / "clip_title.txt"
            title_path.write_text(enhancement.title_text, encoding="utf-8")
            title_filter = _build_title_filter(title_path, font_size, duration, font_file)
            video_filter = f"{video_filter},{title_filter}" if video_filter else title_filter
        run_ffmpeg([
            "ffmpeg",
            "-y",
            "-i",
            str(input_path),
            "-vf",
            video_filter,
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "23",
            "-c:a",
            "aac",
            "-movflags",
            "+faststart",
            str(output_path),
        ])
    return output_path


def _build_bgm_input(config: dict, duration: float) -> list[str]:
    track = resolve_bgm_track(config)
    if track is not None:
        return ["-stream_loop", "-1", "-i", str(track.path)]

    style = str(cfg(config, "bgm", "music_style", "musicStyle", default="upbeat") or "upbeat")
    if style == "none":
        style = "upbeat"
    freq = _BGM_FREQ.get(style, 660)
    return [
        "-f",
        "lavfi",
        "-i",
        f"sine=frequency={freq}:sample_rate=44100:duration={max(duration, 1.0):.3f}",
    ]


def _build_bgm_filter(duration: float, bgm_vol: float) -> str:
    fade_in = min(0.8, max(duration / 8.0, 0.2))
    fade_out = min(1.2, max(duration / 6.0, 0.3))
    fade_out_start = max(0.0, duration - fade_out)
    return (
        f"[1:a]atrim=duration={max(duration, 1.0):.3f},"
        "aresample=async=1:first_pts=0,"
        f"volume={bgm_vol:.2f},"
        f"afade=t=in:st=0:d={fade_in:.3f},"
        f"afade=t=out:st={fade_out_start:.3f}:d={fade_out:.3f}[bgm];"
    )


def _resolve_subtitle_segments(
    input_path: Path,
    duration: float,
    phrases: list[str],
    config: dict,
) -> list[SubtitleSegment]:
    if phrases:
        return _build_manual_segments(phrases, duration)

    auto_subtitle = bool(cfg(config, "auto_subtitle", "autoSubtitle", default=True))
    if auto_subtitle:
        try:
            segments = transcribe_subtitle_segments(input_path, config)
            if segments:
                return segments
        except Exception as exc:
            logger.warning("自动字幕识别失败，回退到默认文案: %s", exc)
    return _build_manual_segments(_DEFAULT_SUBTITLE.split("|"), duration)


def _build_manual_segments(phrases: list[str], duration: float) -> list[SubtitleSegment]:
    slot_count = max(1, len(phrases))
    slot_dur = max(1.5, duration / slot_count)
    segments: list[SubtitleSegment] = []
    for idx, phrase in enumerate(phrases, start=1):
        start = (idx - 1) * slot_dur
        end = min(duration, start + max(1.5, slot_dur - 0.2))
        if end <= start:
            end = start + 1.5
        segments.append(
            SubtitleSegment(
                start_sec=round(start, 3),
                end_sec=round(end, 3),
                text=phrase,
            )
        )
    return segments


def _build_title_filter(title_path: Path, font_size: int, duration: float, font_file: Path | None) -> str:
    title_duration = min(max(duration / 4.0, 1.2), 2.4)
    title_font = max(font_size + 8, 24)
    font_option = _drawtext_fontfile_option(font_file)
    return (
        "drawtext=textfile='"
        + escape_filter_path(title_path)
        + f"':reload=0:{font_option}fontcolor=white:fontsize={title_font}:"
        "box=1:boxcolor=black@0.45:boxborderw=18:"
        "shadowcolor=black@0.35:shadowx=1:shadowy=1:"
        "x=(w-text_w)/2:y=h*0.08:"
        f"enable='between(t\\,0\\,{title_duration:.3f})'"
    )


def _build_subtitle_drawtext_filters(
    segments: list[SubtitleSegment],
    temp_dir: Path,
    style_name: str,
    font_size: int,
    font_file: Path | None,
) -> list[str]:
    if not segments:
        return []

    style = _SUBTITLE_STYLES.get(style_name, _SUBTITLE_STYLES["modern"])
    style_options = ":".join(f"{key}={value}" for key, value in style.items())
    font_option = _drawtext_fontfile_option(font_file)
    filters: list[str] = []
    for idx, segment in enumerate(segments, start=1):
        text_path = temp_dir / f"subtitle_{idx}.txt"
        text_path.write_text(segment.text, encoding="utf-8")
        filters.append(
            "drawtext=textfile='"
            + escape_filter_path(text_path)
            + f"':reload=0:{font_option}fontsize={font_size}:{style_options}:"
            "line_spacing=6:x=(w-text_w)/2:y=h-text_h-24:"
            f"enable='between(t\\,{segment.start_sec:.3f}\\,{segment.end_sec:.3f})'"
        )
    return filters


def _drawtext_fontfile_option(font_file: Path | None) -> str:
    if font_file is None:
        return ""
    return f"fontfile='{escape_filter_path(font_file)}':"


def _resolve_drawtext_fontfile() -> Path | None:
    configured = str(os.getenv("BALLSHOW_SUBTITLE_FONT", "")).strip()
    if configured:
        path = Path(configured).expanduser()
        if path.exists() and path.is_file():
            return path

    windir = Path(os.getenv("WINDIR", "C:/Windows"))
    candidates = [
        windir / "Fonts" / "msyh.ttc",
        windir / "Fonts" / "msyhbd.ttc",
        windir / "Fonts" / "simhei.ttf",
        windir / "Fonts" / "simsun.ttc",
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
        Path("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"),
    ]
    for candidate in candidates:
        if candidate.exists() and candidate.is_file():
            return candidate
    return None
