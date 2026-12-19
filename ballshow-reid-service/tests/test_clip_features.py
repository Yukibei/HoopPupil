import tempfile
import unittest
from pathlib import Path
from re import findall
from unittest import mock

from app.clip import audio, effects, frames
from app.clip.music_library import MusicTrack
from app.clip.subtitle_asr import SubtitleSegment


class ClipFeatureUpgradesTest(unittest.TestCase):
    def test_add_bgm_prefers_resolved_track_for_selected_style(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            input_path = Path(tmp) / "input.mp4"
            output_path = Path(tmp) / "output.mp4"
            preset_file = Path(tmp) / "epic.mp3"
            preset_file.write_bytes(b"preset")
            input_path.write_bytes(b"video")

            with mock.patch(
                "app.clip.audio.resolve_bgm_track",
                return_value=MusicTrack(title="epic", path=preset_file, source="library"),
            ), \
                mock.patch("app.clip.audio.video_meta", return_value={"duration": 12.0}), \
                mock.patch("app.clip.audio.has_audio_stream", return_value=False), \
                mock.patch("app.clip.audio.run_ffmpeg") as run_ffmpeg:
                audio.add_bgm(input_path, output_path, {"music_style": "epic"})

            ffmpeg_args = run_ffmpeg.call_args.args[0]
            self.assertIn(str(preset_file), ffmpeg_args)
            self.assertNotIn("lavfi", ffmpeg_args)
            filter_complex = ffmpeg_args[ffmpeg_args.index("-filter_complex") + 1]
            self.assertIn("afade=t=in", filter_complex)
            self.assertIn("afade=t=out", filter_complex)

    def test_burn_subtitle_uses_requested_style_and_font_size(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            input_path = Path(tmp) / "input.mp4"
            output_path = Path(tmp) / "output.mp4"
            input_path.write_bytes(b"video")

            with mock.patch("app.clip.audio.video_meta", return_value={"duration": 9.0}), \
                 mock.patch("app.clip.audio.run_ffmpeg") as run_ffmpeg:
                audio.burn_subtitle(
                    input_path,
                    output_path,
                    {
                        "subtitle_text": "第一句|第二句",
                        "subtitle_style": "ktv",
                        "font_size": 24,
                    },
                )

            ffmpeg_args = run_ffmpeg.call_args.args[0]
            subtitle_filter = ffmpeg_args[ffmpeg_args.index("-vf") + 1].lower()
            self.assertIn("fontsize=24", subtitle_filter)
            self.assertIn("borderw=3", subtitle_filter)
            self.assertIn("fontcolor=yellow", subtitle_filter)

    def test_burn_subtitle_uses_asr_segments_when_text_is_empty(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            input_path = Path(tmp) / "input.mp4"
            output_path = Path(tmp) / "output.mp4"
            input_path.write_bytes(b"video")

            with mock.patch("app.clip.audio.video_meta", return_value={"duration": 9.0}), \
                mock.patch(
                    "app.clip.audio.transcribe_subtitle_segments",
                    return_value=[
                        SubtitleSegment(start_sec=0.0, end_sec=1.2, text="好球"),
                        SubtitleSegment(start_sec=1.3, end_sec=2.4, text="漂亮"),
                    ],
                ) as transcribe, \
                mock.patch("app.clip.audio.run_ffmpeg") as run_ffmpeg:
                audio.burn_subtitle(
                    input_path,
                    output_path,
                    {
                        "subtitle_text": "",
                        "subtitle_style": "modern",
                        "font_size": 20,
                    },
                )

            transcribe.assert_called_once()
            ffmpeg_args = run_ffmpeg.call_args.args[0]
            subtitle_filter = ffmpeg_args[ffmpeg_args.index("-vf") + 1]
            self.assertIn("fontsize=20", subtitle_filter.lower())
            self.assertIn("drawtext=textfile=", subtitle_filter)

    def test_burn_subtitle_enhances_text_and_adds_title_overlay(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            input_path = Path(tmp) / "input.mp4"
            output_path = Path(tmp) / "output.mp4"
            input_path.write_bytes(b"video")
            captured: dict[str, str] = {}

            def fake_run_ffmpeg(command: list[str]) -> None:
                subtitle_filter = command[command.index("-vf") + 1]
                captured["filter"] = subtitle_filter
                textfiles = findall(r"drawtext=textfile='([^']+)'", subtitle_filter)
                contents = []
                for textfile in textfiles:
                    text_path = _unescape_filter_path(textfile)
                    contents.append(Path(text_path).read_text(encoding="utf-8").strip())
                captured["texts"] = contents

            with mock.patch("app.clip.audio.video_meta", return_value={"duration": 9.0}), \
                mock.patch(
                    "app.clip.audio.transcribe_subtitle_segments",
                    return_value=[
                        SubtitleSegment(start_sec=0.0, end_sec=1.2, text="湖仁这边詹母斯三份命中"),
                        SubtitleSegment(start_sec=1.3, end_sec=2.4, text="快工反击再来一次"),
                    ],
                ), \
                mock.patch("app.clip.audio.run_ffmpeg", side_effect=fake_run_ffmpeg):
                audio.burn_subtitle(
                    input_path,
                    output_path,
                    {
                        "subtitle_text": "",
                        "subtitle_style": "modern",
                        "font_size": 20,
                    },
                )

        self.assertIn("湖人这边詹姆斯【三分】命中", captured["texts"])
        self.assertIn("【快攻反击】再来一次", captured["texts"])
        self.assertIn("快攻反击一波打穿防线", captured["texts"])
        self.assertIn("drawtext=textfile=", captured["filter"])

    def test_apply_effect_builds_zoom_transition_filter(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            input_path = Path(tmp) / "input.mp4"
            output_path = Path(tmp) / "output.mp4"
            input_path.write_bytes(b"video")

            with mock.patch("app.clip.effects.process_frames"), \
                 mock.patch(
                     "app.clip.effects.video_meta",
                     return_value={"duration": 10.0, "width": 1280, "height": 720},
                 ), \
                 mock.patch("app.clip.effects.run_ffmpeg") as run_ffmpeg:
                effects.apply_effect(
                    input_path,
                    output_path,
                    {"filter": "none", "transition": "zoom", "intro_outro": True},
                )

            ffmpeg_args = run_ffmpeg.call_args.args[0]
            transition_filter = ffmpeg_args[ffmpeg_args.index("-vf") + 1]
            self.assertIn("zoompan", transition_filter)
            self.assertIn("s=1280x720", transition_filter)

    def test_watermark_rectangles_supports_center_position(self) -> None:
        rects = effects._watermark_rectangles(1920, 1080, {"watermark_positions": ["center"]})
        self.assertEqual([(806, 475, 307, 129)], rects)

    def test_run_ffmpeg_passes_built_environment(self) -> None:
        with mock.patch("app.clip.frames._build_ffmpeg_env", return_value={"FONTCONFIG_FILE": "demo"}), \
            mock.patch("app.clip.frames.subprocess.run") as subprocess_run:
            frames.run_ffmpeg(["ffmpeg", "-version"])

        self.assertEqual({"FONTCONFIG_FILE": "demo"}, subprocess_run.call_args.kwargs["env"])


def _unescape_filter_path(raw_path: str) -> str:
    return raw_path.replace("\\:", ":").replace("\\'", "'")


if __name__ == "__main__":
    unittest.main()
