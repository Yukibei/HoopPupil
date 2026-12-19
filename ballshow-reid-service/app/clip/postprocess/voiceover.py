from __future__ import annotations

import logging
import os
import re
import subprocess
import tempfile
from collections import Counter
from pathlib import Path
from typing import Mapping

from app.clip.frames import cfg, has_audio_stream, run_ffmpeg, video_meta
from app.clip.scoring_models import ScoreEventPayload

logger = logging.getLogger(__name__)

_PREFERRED_VOICES = (
    "Microsoft Huihui Desktop",
    "Microsoft Huihui",
    "Microsoft Yaoyao",
    "Microsoft Kangkang",
    "Microsoft Zira Desktop",
)
_ACTION_HINTS = {
    "three_pointer": "外线开火",
    "two_pointer": "稳定终结",
    "dunk": "强势暴扣",
    "free_throw": "关键罚球",
    "block": "防守封盖",
    "steal": "抢断反击",
}
_WINDOWS_TTS_SCRIPT = """param(
    [string]$TextFile,
    [string]$OutputFile,
    [string]$PreferredVoice,
    [int]$RateValue
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$text = Get-Content -LiteralPath $TextFile -Raw -Encoding UTF8
if ([string]::IsNullOrWhiteSpace($text)) { throw 'voiceover text is empty' }
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$available = $synth.GetInstalledVoices() | ForEach-Object { $_.VoiceInfo.Name }
if (-not [string]::IsNullOrWhiteSpace($PreferredVoice) -and ($available -contains $PreferredVoice)) {
    $synth.SelectVoice($PreferredVoice)
} else {
    foreach ($candidate in @('Microsoft Huihui Desktop','Microsoft Huihui','Microsoft Yaoyao','Microsoft Kangkang','Microsoft Zira Desktop')) {
        if ($available -contains $candidate) {
            $synth.SelectVoice($candidate)
            break
        }
    }
}
$synth.Rate = $RateValue
$synth.Volume = 100
$synth.SetOutputToWaveFile($OutputFile)
$synth.Speak($text)
$synth.Dispose()
"""


def add_voiceover(
    input_path: Path,
    output_path: Path,
    narration_text: str,
    config: Mapping[str, object] | None = None,
) -> Path:
    options = dict(config or {})
    text = _sanitize_narration_text(narration_text)
    if not text:
        raise RuntimeError("配音文案为空，无法生成默认旁白")

    temp_root = output_path.parent if output_path.parent.exists() else input_path.parent
    with tempfile.TemporaryDirectory(prefix="ballshow_voiceover_", dir=str(temp_root)) as tmp:
        tmp_dir = Path(tmp)
        voice_path = tmp_dir / "voiceover.wav"
        _synthesize_windows_voice(text, voice_path, options, tmp_dir)
        _mix_voiceover_track(input_path, output_path, voice_path, options)
    return output_path


def build_default_voiceover_text(
    events: list[ScoreEventPayload],
    segment_count: int,
    player_name: str = "",
) -> str:
    highlight_events = [event for event in events if bool(event.get("is_highlight"))]
    total = max(segment_count, len(highlight_events), 1)
    counter = Counter(_normalize_action_type(event.get("action_type")) for event in highlight_events)
    counter.pop("", None)

    target_name = str(player_name or "").strip()
    if target_name:
        opening = f"为你生成{target_name}的专属持球进攻得分集锦，精选{total}个高光回合。"
    else:
        opening = f"为你生成本场持球进攻得分集锦，精选{total}个高光回合。"
    detail = _build_action_summary(counter)
    closing = "一起回看这波精彩表现。"
    return _sanitize_narration_text(f"{opening}{detail}{closing}")


def _build_action_summary(counter: Counter[str]) -> str:
    if counter.get("dunk", 0) and counter.get("three_pointer", 0):
        return "既有外线开火，也有强势暴扣。"
    if counter.get("dunk", 0):
        return "其中包含强势冲筐终结。"
    if counter.get("three_pointer", 0):
        return "外线火力持续施压。"
    if counter.get("block", 0) or counter.get("steal", 0):
        return "攻防转换也有关键回合。"
    if counter.get("two_pointer", 0) or counter.get("free_throw", 0):
        return "中近距离终结把握不错。"

    ordered = [name for name, _count in counter.most_common(2) if name in _ACTION_HINTS]
    if not ordered:
        return "关键得分回合都集中在这里。"
    hints = "、".join(_ACTION_HINTS[name] for name in ordered)
    return f"重点回看{hints}。"


def _mix_voiceover_track(
    input_path: Path,
    output_path: Path,
    voice_path: Path,
    config: Mapping[str, object],
) -> None:
    duration = float(video_meta(input_path)["duration"] or 0.0)
    voice_duration = _probe_media_duration(voice_path)
    duck_until = min(duration or voice_duration, voice_duration + 0.2)
    voice_gain = _clamp_float(cfg(config, "voiceover_gain", "voiceoverGain", default=1.12), 0.4, 2.0, 1.12)
    ducking = _clamp_float(cfg(config, "voiceover_ducking", "voiceoverDucking", default=0.32), 0.1, 1.0, 0.32)
    fade_in = min(0.12, max(voice_duration / 8.0, 0.05))
    fade_out = min(0.25, max(voice_duration / 6.0, 0.08))
    fade_out_start = max(0.0, voice_duration - fade_out)

    if has_audio_stream(input_path):
        filter_complex = (
            f"[0:a]volume='if(lt(t\\,{duck_until:.3f})\\,{ducking:.3f}\\,1)',"
            "aresample=async=1:first_pts=0[base];"
            f"[1:a]volume={voice_gain:.3f},"
            f"afade=t=in:st=0:d={fade_in:.3f},"
            f"afade=t=out:st={fade_out_start:.3f}:d={fade_out:.3f}[voice];"
            "[base][voice]amix=inputs=2:duration=first:dropout_transition=0[mix]"
        )
        command = [
            "ffmpeg",
            "-y",
            "-i",
            str(input_path),
            "-i",
            str(voice_path),
            "-filter_complex",
            filter_complex,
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
        ]
    else:
        audio_duration = max(duration, voice_duration + 0.2, 1.0)
        filter_complex = (
            "[2:a]volume=0.0[base];"
            f"[1:a]volume={voice_gain:.3f},"
            f"afade=t=in:st=0:d={fade_in:.3f},"
            f"afade=t=out:st={fade_out_start:.3f}:d={fade_out:.3f}[voice];"
            "[base][voice]amix=inputs=2:duration=first:dropout_transition=0[mix]"
        )
        command = [
            "ffmpeg",
            "-y",
            "-i",
            str(input_path),
            "-i",
            str(voice_path),
            "-f",
            "lavfi",
            "-t",
            f"{audio_duration:.3f}",
            "-i",
            "anullsrc=r=24000:cl=mono",
            "-filter_complex",
            filter_complex,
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
        ]
    run_ffmpeg(command)


def _synthesize_windows_voice(
    narration_text: str,
    output_path: Path,
    config: Mapping[str, object],
    temp_dir: Path,
) -> None:
    script_path = temp_dir / "voiceover.ps1"
    text_path = temp_dir / "voiceover.txt"
    script_path.write_text(_WINDOWS_TTS_SCRIPT, encoding="utf-8")
    text_path.write_text(narration_text, encoding="utf-8")

    preferred_voice = str(cfg(config, "voiceover_voice", "voiceoverVoice", default="") or "").strip()
    rate = _clamp_int(cfg(config, "voiceover_rate", "voiceoverRate", default=-1), -5, 5, -1)
    command = [
        _resolve_powershell_command(),
        "-NoProfile",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        _to_windows_path(script_path),
        _to_windows_path(text_path),
        _to_windows_path(output_path),
        preferred_voice,
        str(rate),
    ]
    try:
        subprocess.run(command, check=True, capture_output=True, text=True)
    except FileNotFoundError as exc:
        raise RuntimeError("当前环境未找到 powershell.exe，无法生成中文旁白") from exc
    except subprocess.CalledProcessError as exc:
        stderr = (exc.stderr or exc.stdout or "").strip()
        raise RuntimeError(stderr or "Windows 语音合成失败") from exc


def _probe_media_duration(path: Path) -> float:
    try:
        result = subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                str(path),
            ],
            check=True,
            capture_output=True,
            text=True,
        )
    except (FileNotFoundError, subprocess.CalledProcessError) as exc:
        raise RuntimeError(f"无法读取旁白音频时长: {path}") from exc
    return max(0.1, float((result.stdout or "0").strip() or 0.0))


def _resolve_powershell_command() -> str:
    return "powershell.exe" if os.name != "nt" else "powershell"


def _to_windows_path(path: Path) -> str:
    raw = str(path)
    if re.match(r"^/mnt/[a-zA-Z]/", raw):
        drive = raw[5].upper()
        rest = raw[6:].replace("/", "\\")
        return f"{drive}:{rest}"
    return raw


def _normalize_action_type(action_type: object) -> str:
    return str(action_type or "").strip().lower()


def _sanitize_narration_text(text: str) -> str:
    normalized = re.sub(r"\s+", "", str(text or "").strip())
    normalized = normalized.replace("【", "").replace("】", "")
    normalized = re.sub(r"[“”\"']", "", normalized)
    return normalized[:72]


def _clamp_float(value: object, minimum: float, maximum: float, default: float) -> float:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return default
    return max(minimum, min(maximum, number))


def _clamp_int(value: object, minimum: int, maximum: int, default: int) -> int:
    try:
        number = int(value)
    except (TypeError, ValueError):
        return default
    return max(minimum, min(maximum, number))
