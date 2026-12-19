import hashlib
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from app.clip import subtitle_asr
from app.clip.subtitle_asr import (
    SubtitleSegment,
    enhance_subtitle_segments,
    transcribe_subtitle_segments,
)


class ClipSubtitleAsrTest(unittest.TestCase):
    def test_transcribe_subtitle_segments_supports_bilingual_output(self) -> None:
        primary = {
            "language": "zh",
            "segments": [
                {"start": 0.0, "end": 1.0, "text": "精彩进球"},
                {"start": 1.1, "end": 2.0, "text": "全场欢呼"},
            ],
        }
        translated = {
            "language": "zh",
            "segments": [
                {"start": 0.0, "end": 1.0, "text": "Great bucket"},
                {"start": 1.1, "end": 2.0, "text": "Crowd erupts"},
            ],
        }

        with mock.patch("app.clip.subtitle_asr.has_audio_stream", return_value=True), \
            mock.patch(
                "app.clip.subtitle_asr._run_whisper",
                side_effect=[primary, translated],
            ):
            segments = transcribe_subtitle_segments(
                Path("demo.mp4"),
                {"language": "zh-en", "asr_model": "base"},
            )

        self.assertEqual(2, len(segments))
        self.assertEqual("精彩进球\nGreat bucket", segments[0].text)
        self.assertEqual("全场欢呼\nCrowd erupts", segments[1].text)

    def test_transcribe_subtitle_segments_requires_audio_stream(self) -> None:
        with mock.patch("app.clip.subtitle_asr.has_audio_stream", return_value=False):
            with self.assertRaisesRegex(RuntimeError, "视频不包含音频"):
                transcribe_subtitle_segments(Path("demo.mp4"), {"language": "zh"})

    def test_transcribe_subtitle_segments_merges_duplicate_lines(self) -> None:
        duplicated = {
            "language": "zh",
            "segments": [
                {"start": 0.0, "end": 0.8, "text": "漂亮"},
                {"start": 0.81, "end": 1.6, "text": "漂亮"},
            ],
        }

        with mock.patch("app.clip.subtitle_asr.has_audio_stream", return_value=True), \
            mock.patch("app.clip.subtitle_asr._run_whisper", return_value=duplicated):
            segments = transcribe_subtitle_segments(Path("demo.mp4"), {"language": "zh"})

        self.assertEqual([SubtitleSegment(start_sec=0.0, end_sec=1.6, text="漂亮")], segments)

    def test_transcribe_subtitle_segments_uses_small_for_chinese_and_drops_prompt_artifact(self) -> None:
        primary = {
            "language": "zh",
            "segments": [
                {"start": 0.0, "end": 1.5, "text": "沒有攝影師怎麼辦"},
                {"start": 30.0, "end": 32.0, "text": "请输出简体中文字幕。"},
            ],
        }

        with mock.patch("app.clip.subtitle_asr.has_audio_stream", return_value=True), \
            mock.patch("app.clip.subtitle_asr._run_whisper", return_value=primary) as run_whisper:
            segments = transcribe_subtitle_segments(Path("demo.mp4"), {"language": "zh"})

        self.assertEqual([SubtitleSegment(start_sec=0.0, end_sec=1.5, text="沒有攝影師怎麼辦")], segments)
        run_whisper.assert_called_once()
        self.assertEqual("small", run_whisper.call_args.kwargs["model_name"])
        self.assertEqual(subtitle_asr._ZH_INITIAL_PROMPT, run_whisper.call_args.kwargs["initial_prompt"])

    def test_enhance_subtitle_segments_corrects_terms_highlights_keywords_and_generates_title(self) -> None:
        result = enhance_subtitle_segments(
            [
                SubtitleSegment(start_sec=0.0, end_sec=1.1, text="湖仁这边詹母斯三份命中"),
                SubtitleSegment(start_sec=1.2, end_sec=2.4, text="快工反击再来一次"),
            ],
            {"language": "zh"},
        )

        self.assertEqual("湖人这边詹姆斯【三分】命中", result.segments[0].text)
        self.assertEqual("【快攻反击】再来一次", result.segments[1].text)
        self.assertEqual("快攻反击一波打穿防线", result.title_text)

    def test_enhance_subtitle_segments_converts_traditional_chinese_to_simplified(self) -> None:
        result = enhance_subtitle_segments(
            [SubtitleSegment(start_sec=0.0, end_sec=1.0, text="沒有攝影師怎麼辦")],
            {"language": "zh"},
        )

        self.assertEqual("没有摄影师怎么办", result.segments[0].text)

    def test_load_whisper_model_prefers_managed_local_checkpoint(self) -> None:
        fake_whisper = mock.Mock()
        fake_whisper.load_model.return_value = object()
        subtitle_asr._load_whisper_model.cache_clear()

        with mock.patch("app.clip.subtitle_asr._load_whisper_module", return_value=fake_whisper), \
            mock.patch(
                "app.clip.subtitle_asr._ensure_whisper_model_reference",
                return_value="./models/whisper/base.pt",
            ):
            model = subtitle_asr._load_whisper_model("base", "cpu")

        self.assertIsNotNone(model)
        fake_whisper.load_model.assert_called_once_with(
            "./models/whisper/base.pt",
            device="cpu",
        )

    def test_ensure_whisper_checkpoint_downloads_when_cache_is_invalid(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            model_dir = Path(tmp)
            checkpoint_path = model_dir / "base.pt"
            checkpoint_path.write_bytes(b"")
            content = b"ballshow-whisper-model"
            expected_sha256 = hashlib.sha256(content).hexdigest()
            url = f"https://example.com/{expected_sha256}/base.pt"

            with mock.patch("app.clip.subtitle_asr._resolve_whisper_model_dir", return_value=model_dir), \
                mock.patch("app.clip.subtitle_asr._download_whisper_checkpoint") as download:
                download.side_effect = lambda _url, path: path.write_bytes(content)
                resolved = subtitle_asr._ensure_whisper_checkpoint(url)

            self.assertEqual(checkpoint_path, resolved)
            self.assertEqual(content, checkpoint_path.read_bytes())


if __name__ == "__main__":
    unittest.main()
