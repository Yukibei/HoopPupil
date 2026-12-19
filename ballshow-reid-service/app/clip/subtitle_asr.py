"""Whisper 自动字幕识别。"""

from __future__ import annotations

import hashlib
import importlib
import logging
import os
import re
import shutil
import tempfile
import traceback
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any

import httpx

from app.clip.frames import cfg, has_audio_stream, run_ffmpeg

_SERVICE_ROOT = Path(__file__).resolve().parents[2]
_DEFAULT_WHISPER_MODEL_DIR = _SERVICE_ROOT / "models" / "whisper"
_WHISPER_TIMEOUT = httpx.Timeout(30.0, read=600.0)
_WHISPER_CHUNK_SIZE = 1024 * 1024
_DEFAULT_ASR_MODEL = "base"
_DEFAULT_CHINESE_ASR_MODEL = "small"
logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class SubtitleSegment:
    start_sec: float
    end_sec: float
    text: str


@dataclass(frozen=True)
class SubtitleEnhancementResult:
    segments: list[SubtitleSegment]
    title_text: str


_TEXT_CORRECTIONS: tuple[tuple[str, str], ...] = (
    ("沒有", "没有"),
    ("怎麼", "怎么"),
    ("這邊", "这边"),
    ("攝影師", "摄影师"),
    ("教你一招", "教你一招"),
    ("快攻反攻", "快攻反击"),
    ("三份线", "三分线"),
    ("湖仁", "湖人"),
    ("勇土", "勇士"),
    ("雷停", "雷霆"),
    ("詹母斯", "詹姆斯"),
    ("库理", "库里"),
    ("东七奇", "东契奇"),
    ("字母歌", "字母哥"),
    ("约老师", "约基奇"),
    ("快工", "快攻"),
    ("三份", "三分"),
    ("助功", "助攻"),
    ("蓝框", "篮筐"),
    ("兰筐", "篮筐"),
    ("蓝板", "篮板"),
    ("兰板", "篮板"),
    ("爆扣", "暴扣"),
    ("绝沙", "绝杀"),
)

_HIGHLIGHT_TERMS: tuple[str, ...] = (
    "快攻反击",
    "关键封盖",
    "压哨绝杀",
    "三分",
    "绝杀",
    "暴扣",
    "扣篮",
    "封盖",
    "助攻",
    "抢断",
    "快攻",
    "反击",
    "上篮",
    "篮板",
)

_HIGHLIGHT_PATTERN = re.compile("|".join(re.escape(term) for term in _HIGHLIGHT_TERMS))
_ZH_INITIAL_PROMPT = (
    "简体中文 篮球 解说 训练 三分 两分 罚球 快攻 反击 助攻 篮板 抢断 盖帽 绝杀 扣篮 上篮 篮筐 篮网 湖人 勇士 詹姆斯 库里 东契奇 约基奇"
)
_TRADITIONAL_CHAR_MAP = str.maketrans({
    "沒": "没",
    "麼": "么",
    "這": "这",
    "攝": "摄",
    "師": "师",
    "辦": "办",
    "輸": "输",
    "齣": "出",
    "體": "体",
    "臺": "台",
    "網": "网",
    "籃": "篮",
    "說": "说",
    "講": "讲",
    "員": "员",
    "隊": "队",
    "嗎": "吗",
    "時": "时",
    "點": "点",
    "種": "种",
    "龍": "龙",
    "絕": "绝",
    "殺": "杀",
    "蓋": "盖",
    "擋": "挡",
    "搶": "抢",
    "歡": "欢",
    "聲": "声",
    "為": "为",
    "個": "个",
    "長": "长",
})
_PROMPT_ARTIFACTS: tuple[str, ...] = (
    "请输出简体中文字幕",
    "输出简体中文字幕",
    "请输出中文字幕",
    "输出中文字幕",
    "请输出简体中文",
)


def transcribe_subtitle_segments(input_path: Path, config: dict) -> list[SubtitleSegment]:
    if not has_audio_stream(input_path):
        raise RuntimeError("视频不包含音频，无法自动生成字幕")

    subtitle_language = str(cfg(config, "language", default="zh") or "zh").lower().strip()
    default_model = _default_asr_model(subtitle_language)
    model_name = str(cfg(config, "asr_model", "asrModel", default=default_model) or default_model).strip()
    device = _resolve_device(str(cfg(config, "asr_device", "asrDevice", default="auto") or "auto"))
    initial_prompt = _resolve_initial_prompt(subtitle_language)

    if subtitle_language == "en":
        english_result = _run_whisper(
            input_path=input_path,
            model_name=model_name,
            device=device,
            task="translate",
            language=None,
            initial_prompt=None,
        )
        segments = _normalize_segments(english_result.get("segments"))
        if segments:
            return segments
        raise RuntimeError("Whisper 未识别到可用语音内容")

    primary_result = _run_whisper(
        input_path=input_path,
        model_name=model_name,
        device=device,
        task="transcribe",
        language=None if subtitle_language == "zh-en" else subtitle_language,
        initial_prompt=initial_prompt,
    )
    primary_segments = _normalize_segments(primary_result.get("segments"))
    primary_segments = _drop_prompt_artifacts(primary_segments)
    if not primary_segments:
        raise RuntimeError("Whisper 未识别到可用语音内容")

    if subtitle_language != "zh-en":
        return primary_segments

    translated_result = _run_whisper(
        input_path=input_path,
        model_name=model_name,
        device=device,
        task="translate",
        language=primary_result.get("language"),
        initial_prompt=initial_prompt,
    )
    translated_segments = _normalize_segments(translated_result.get("segments"))
    translated_segments = _drop_prompt_artifacts(translated_segments)
    if not translated_segments:
        return primary_segments
    return _merge_bilingual(primary_segments, translated_segments)


def _normalize_segments(raw_segments: Any) -> list[SubtitleSegment]:
    if not isinstance(raw_segments, list):
        return []

    normalized: list[SubtitleSegment] = []
    for item in raw_segments:
        if not isinstance(item, dict):
            continue
        text = str(item.get("text") or "").strip()
        if not text:
            continue
        start = max(0.0, float(item.get("start") or 0.0))
        end = max(start + 0.25, float(item.get("end") or (start + 1.5)))
        segment = SubtitleSegment(
            start_sec=round(start, 3),
            end_sec=round(end, 3),
            text=text,
        )
        if normalized and segment.text == normalized[-1].text and segment.start_sec <= normalized[-1].end_sec + 0.2:
            previous = normalized[-1]
            normalized[-1] = SubtitleSegment(
                start_sec=previous.start_sec,
                end_sec=segment.end_sec,
                text=previous.text,
            )
            continue
        normalized.append(segment)
    return normalized


def enhance_subtitle_segments(
    segments: list[SubtitleSegment],
    config: dict,
) -> SubtitleEnhancementResult:
    if not segments:
        return SubtitleEnhancementResult(segments=[], title_text="")

    if not _as_bool(cfg(config, "subtitle_enhance", "subtitleEnhance", default=True), True):
        return SubtitleEnhancementResult(segments=segments, title_text="")

    highlight_enabled = _as_bool(
        cfg(config, "subtitle_highlight", "subtitleHighlight", default=True),
        True,
    )
    analysis_lines: list[str] = []
    enhanced: list[SubtitleSegment] = []
    for segment in segments:
        corrected_text, highlighted_text = _enhance_text(segment.text, highlight_enabled)
        analysis_lines.append(_primary_analysis_text(corrected_text))
        enhanced.append(
            SubtitleSegment(
                start_sec=segment.start_sec,
                end_sec=segment.end_sec,
                text=highlighted_text,
            )
        )

    title_text = _resolve_title_text(analysis_lines, config)
    return SubtitleEnhancementResult(segments=_merge_adjacent_segments(enhanced), title_text=title_text)


def _merge_bilingual(
    primary_segments: list[SubtitleSegment],
    translated_segments: list[SubtitleSegment],
) -> list[SubtitleSegment]:
    merged: list[SubtitleSegment] = []
    trans_index = 0
    for primary in primary_segments:
        while trans_index + 1 < len(translated_segments) and translated_segments[trans_index].end_sec < primary.start_sec:
            trans_index += 1
        translated = translated_segments[trans_index]
        translated_text = translated.text.strip()
        if translated_text and translated_text.lower() != primary.text.strip().lower():
            text = f"{primary.text}\n{translated_text}"
        else:
            text = primary.text
        merged.append(
            SubtitleSegment(
                start_sec=primary.start_sec,
                end_sec=primary.end_sec,
                text=text,
            )
        )
    return merged


def _enhance_text(text: str, highlight_enabled: bool) -> tuple[str, str]:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    if not lines:
        return "", ""

    corrected_lines: list[str] = []
    highlighted_lines: list[str] = []
    for line in lines:
        corrected = _apply_corrections(line)
        corrected_lines.append(corrected)
        highlighted_lines.append(_apply_highlights(corrected) if highlight_enabled else corrected)
    return "\n".join(corrected_lines), "\n".join(highlighted_lines)


def _apply_corrections(text: str) -> str:
    normalized = re.sub(r"\s+", "", text).translate(_TRADITIONAL_CHAR_MAP)
    for source, target in _TEXT_CORRECTIONS:
        normalized = normalized.replace(source, target)
    return normalized


def _drop_prompt_artifacts(segments: list[SubtitleSegment]) -> list[SubtitleSegment]:
    return [segment for segment in segments if not _looks_like_prompt_artifact(segment.text)]


def _looks_like_prompt_artifact(text: str) -> bool:
    normalized = re.sub(r"[，。,.！？!?：:；;、“”\"'【】\[\]\s]+", "", text).translate(_TRADITIONAL_CHAR_MAP)
    if not normalized:
        return True
    return any(
        artifact in normalized and len(normalized) <= len(artifact) + 4
        for artifact in _PROMPT_ARTIFACTS
    )


def _default_asr_model(subtitle_language: str) -> str:
    if subtitle_language.startswith("zh"):
        return _DEFAULT_CHINESE_ASR_MODEL
    return _DEFAULT_ASR_MODEL


def _resolve_initial_prompt(subtitle_language: str) -> str | None:
    if subtitle_language.startswith("zh"):
        return _ZH_INITIAL_PROMPT
    return None


def _apply_highlights(text: str) -> str:
    return _HIGHLIGHT_PATTERN.sub(lambda match: f"【{match.group(0)}】", text)


def _primary_analysis_text(text: str) -> str:
    return next((line for line in text.splitlines() if line.strip()), "")


def _resolve_title_text(lines: list[str], config: dict) -> str:
    manual_title = str(cfg(config, "subtitle_title", "subtitleTitle", default="") or "").strip()
    if manual_title:
        return manual_title
    if not _as_bool(cfg(config, "auto_title", "autoTitle", default=True), True):
        return ""

    combined = "".join(lines)
    if not combined:
        return ""
    if "绝杀" in combined:
        return "绝杀时刻点燃全场"
    if "封盖" in combined and "反击" in combined:
        return "关键封盖后反击得手"
    if "快攻反击" in combined or ("快攻" in combined and "反击" in combined):
        return "快攻反击一波打穿防线"
    if combined.count("三分") >= 2:
        return "外线连击持续拉开比分"
    if "暴扣" in combined or "扣篮" in combined:
        return "强势冲筐完成暴扣"
    if "抢断" in combined:
        return "抢断之后一条龙终结"
    if "助攻" in combined:
        return "团队配合撕开防线"
    if "三分" in combined:
        return "外线开火继续施压"
    return "连续施压打出比赛气势"


def _merge_adjacent_segments(segments: list[SubtitleSegment]) -> list[SubtitleSegment]:
    merged: list[SubtitleSegment] = []
    for segment in segments:
        if merged and segment.text == merged[-1].text and segment.start_sec <= merged[-1].end_sec + 0.2:
            previous = merged[-1]
            merged[-1] = SubtitleSegment(
                start_sec=previous.start_sec,
                end_sec=segment.end_sec,
                text=previous.text,
            )
            continue
        merged.append(segment)
    return merged


def _as_bool(value: Any, default: bool) -> bool:
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        normalized = value.strip().lower()
        if normalized in {"", "0", "false", "no", "off"}:
            return False
        if normalized in {"1", "true", "yes", "on"}:
            return True
    return bool(value)


def _resolve_device(preferred: str) -> str:
    choice = preferred.lower().strip()
    if choice in {"cpu", "cuda"}:
        if choice == "cuda" and not _cuda_available():
            return "cpu"
        return choice
    return "cuda" if _cuda_available() else "cpu"


def _cuda_available() -> bool:
    try:
        torch = importlib.import_module("torch")
    except ImportError:
        return False
    cuda = getattr(torch, "cuda", None)
    return bool(cuda is not None and cuda.is_available())


@lru_cache(maxsize=4)
def _load_whisper_model(model_name: str, device: str):
    whisper = _load_whisper_module()
    model_reference = _ensure_whisper_model_reference(whisper, model_name)
    try:
        return whisper.load_model(model_reference, device=device)
    except Exception as exc:
        raise RuntimeError(f"Whisper 模型加载失败: {exc}") from exc


def _load_whisper_module():
    try:
        return importlib.import_module("whisper")
    except ImportError as exc:
        raise RuntimeError("未安装 openai-whisper，无法自动生成字幕") from exc


def _ensure_whisper_model_reference(whisper_module: Any, model_name: str) -> str:
    explicit_path = Path(model_name).expanduser()
    if explicit_path.exists():
        return str(explicit_path)

    model_urls = getattr(whisper_module, "_MODELS", {})
    if model_name not in model_urls:
        return model_name
    return str(_ensure_whisper_checkpoint(model_urls[model_name]))


def _ensure_whisper_checkpoint(model_url: str) -> Path:
    model_dir = _resolve_whisper_model_dir()
    model_dir.mkdir(parents=True, exist_ok=True)

    expected_sha256 = model_url.rstrip("/").split("/")[-2]
    target_path = model_dir / Path(model_url).name
    if _is_valid_checkpoint(target_path, expected_sha256):
        return target_path

    temp_path = target_path.with_suffix(target_path.suffix + ".download")
    target_path.unlink(missing_ok=True)
    temp_path.unlink(missing_ok=True)

    try:
        _download_whisper_checkpoint(model_url, temp_path)
        actual_sha256 = _file_sha256(temp_path)
        if actual_sha256 != expected_sha256:
            raise RuntimeError(
                f"Whisper 模型校验失败: expected={expected_sha256} actual={actual_sha256}"
            )
        temp_path.replace(target_path)
        return target_path
    except Exception:
        temp_path.unlink(missing_ok=True)
        raise


def _resolve_whisper_model_dir() -> Path:
    configured_dir = os.getenv("BALLSHOW_WHISPER_MODEL_DIR", "").strip()
    if configured_dir:
        return Path(configured_dir).expanduser()
    return _DEFAULT_WHISPER_MODEL_DIR


def _is_valid_checkpoint(path: Path, expected_sha256: str) -> bool:
    if not path.exists() or not path.is_file() or path.stat().st_size <= 0:
        return False
    return _file_sha256(path) == expected_sha256


def _download_whisper_checkpoint(model_url: str, target_path: Path) -> None:
    target_path.parent.mkdir(parents=True, exist_ok=True)
    with httpx.Client(follow_redirects=True, timeout=_WHISPER_TIMEOUT) as client:
        with client.stream("GET", model_url) as response:
            response.raise_for_status()
            with open(target_path, "wb") as handle:
                for chunk in response.iter_bytes(chunk_size=_WHISPER_CHUNK_SIZE):
                    if not chunk:
                        continue
                    handle.write(chunk)

    if not target_path.exists() or target_path.stat().st_size <= 0:
        raise RuntimeError("Whisper 模型下载失败: 下载结果为空文件")


def _file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        while True:
            chunk = handle.read(_WHISPER_CHUNK_SIZE)
            if not chunk:
                break
            digest.update(chunk)
    return digest.hexdigest()


def _run_whisper(
    *,
    input_path: Path,
    model_name: str,
    device: str,
    task: str,
    language: str | None,
    initial_prompt: str | None,
) -> dict[str, Any]:
    model = _load_whisper_model(model_name, device)
    fp16 = device == "cuda"
    try:
        with _prepare_whisper_audio_source(input_path) as whisper_source:
            result = model.transcribe(
                str(whisper_source),
                task=task,
                language=language,
                verbose=None,
                fp16=fp16,
                initial_prompt=initial_prompt,
            )
    except Exception as exc:
        logger.error(
            "whisper/transcribe failed model=%s device=%s task=%s language=%s input=%s exc_type=%s exc=%r\n%s",
            model_name,
            device,
            task,
            language,
            input_path,
            type(exc).__name__,
            exc,
            traceback.format_exc(),
        )
        raise RuntimeError(f"Whisper 转写失败: {exc}") from exc
    if not isinstance(result, dict):
        raise RuntimeError("Whisper 返回了无效结果")
    return result


def _prepare_whisper_audio_source(input_path: Path):
    temp_dir = tempfile.TemporaryDirectory(prefix="ballshow_whisper_")
    try:
        working_input = Path(temp_dir.name) / f"source{input_path.suffix.lower() or '.mp4'}"
        source_for_ffmpeg = input_path
        if _needs_ascii_safe_copy(input_path):
            shutil.copyfile(input_path, working_input)
            source_for_ffmpeg = working_input

        audio_path = Path(temp_dir.name) / "source.wav"
        run_ffmpeg([
            "ffmpeg",
            "-y",
            "-i",
            str(source_for_ffmpeg),
            "-vn",
            "-ac",
            "1",
            "-ar",
            "16000",
            "-c:a",
            "pcm_s16le",
            str(audio_path),
        ])
        return _WhisperPreparedAudio(temp_dir=temp_dir, audio_path=audio_path)
    except Exception:
        temp_dir.cleanup()
        raise


@dataclass(frozen=True)
class _WhisperPreparedAudio:
    temp_dir: tempfile.TemporaryDirectory
    audio_path: Path

    def __enter__(self) -> Path:
        return self.audio_path

    def __exit__(self, exc_type, exc, tb) -> None:
        self.temp_dir.cleanup()


def _needs_ascii_safe_copy(input_path: Path) -> bool:
    try:
        str(input_path).encode("ascii")
    except UnicodeEncodeError:
        return True
    return False
