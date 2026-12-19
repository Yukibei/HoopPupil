import tempfile
import unittest
from pathlib import Path
from unittest import mock

from app.clip.postprocess.finish_pipeline import finalize_scoring_highlight
from app.clip.postprocess.voiceover import add_voiceover, build_default_voiceover_text


class ClipPostprocessPipelineTest(unittest.TestCase):
    def test_build_default_voiceover_text_prefers_basketball_actions(self) -> None:
        text = build_default_voiceover_text(
            events=[
                {"is_highlight": True, "action_type": "three_pointer"},
                {"is_highlight": True, "action_type": "dunk"},
            ],
            segment_count=2,
        )
        self.assertIn("精选2个高光回合", text)
        self.assertIn("外线开火", text)
        self.assertIn("强势暴扣", text)

    def test_finalize_scoring_highlight_runs_subtitle_then_voiceover_when_explicitly_enabled(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            output_path = Path(tmp) / "highlight.mp4"
            output_path.write_text("base", encoding="utf-8")
            calls: list[tuple[str, str, str]] = []

            def fake_burn(input_path: Path, output: Path, config: dict) -> Path:
                calls.append(("subtitle", input_path.name, str(config.get("auto_subtitle"))))
                output.write_text("subtitle-stage", encoding="utf-8")
                return output

            def fake_voice(input_path: Path, output: Path, text: str, _config: dict) -> Path:
                calls.append(("voiceover", input_path.name, text))
                output.write_text(text, encoding="utf-8")
                return output

            with mock.patch("app.clip.postprocess.finish_pipeline.burn_subtitle", side_effect=fake_burn), \
                 mock.patch("app.clip.postprocess.finish_pipeline.add_voiceover", side_effect=fake_voice):
                result = finalize_scoring_highlight(
                    output_path=output_path,
                    events=[{"is_highlight": True, "action_type": "dunk"}],
                    segment_count=1,
                    config={"auto_finish_voiceover": True},
                )

            self.assertEqual(output_path, result)
            self.assertEqual("subtitle", calls[0][0])
            self.assertEqual("highlight.mp4", calls[0][1])
            self.assertEqual("voiceover", calls[1][0])
            self.assertEqual("highlight_subtitle.mp4", calls[1][1])
            self.assertIn("精选1个高光回合", output_path.read_text(encoding="utf-8"))

    def test_finalize_scoring_highlight_disables_voiceover_by_default(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            output_path = Path(tmp) / "highlight.mp4"
            output_path.write_text("base", encoding="utf-8")
            calls: list[str] = []

            def fake_burn(_input_path: Path, output: Path, _config: dict) -> Path:
                calls.append("subtitle")
                output.write_text("subtitle-stage", encoding="utf-8")
                return output

            with mock.patch("app.clip.postprocess.finish_pipeline.burn_subtitle", side_effect=fake_burn), \
                 mock.patch("app.clip.postprocess.finish_pipeline.add_voiceover") as voice_mock:
                finalize_scoring_highlight(
                    output_path=output_path,
                    events=[{"is_highlight": True, "action_type": "dunk"}],
                    segment_count=1,
                    config={},
                )

            self.assertEqual(["subtitle"], calls)
            voice_mock.assert_not_called()
            self.assertEqual("subtitle-stage", output_path.read_text(encoding="utf-8"))

    def test_finalize_scoring_highlight_keeps_subtitle_output_when_voiceover_fails(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            output_path = Path(tmp) / "highlight.mp4"
            output_path.write_text("base", encoding="utf-8")

            def fake_burn(_input_path: Path, output: Path, _config: dict) -> Path:
                output.write_text("subtitle-only", encoding="utf-8")
                return output

            with mock.patch("app.clip.postprocess.finish_pipeline.burn_subtitle", side_effect=fake_burn), \
                 mock.patch(
                     "app.clip.postprocess.finish_pipeline.add_voiceover",
                     side_effect=RuntimeError("voiceover failed"),
                 ):
                finalize_scoring_highlight(
                    output_path=output_path,
                    events=[{"is_highlight": True, "action_type": "block"}],
                    segment_count=1,
                    config={},
                )

            self.assertEqual("subtitle-only", output_path.read_text(encoding="utf-8"))

    def test_finalize_scoring_highlight_falls_back_to_event_subtitle_when_video_has_no_audio(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            output_path = Path(tmp) / "highlight.mp4"
            output_path.write_text("base", encoding="utf-8")
            subtitle_config: dict[str, object] = {}

            def fake_burn(_input_path: Path, output: Path, config: dict) -> Path:
                subtitle_config.update(config)
                output.write_text("subtitle-stage", encoding="utf-8")
                return output

            def fake_voice(input_path: Path, output: Path, text: str, _config: dict) -> Path:
                output.write_text(text, encoding="utf-8")
                return output

            with mock.patch("app.clip.postprocess.finish_pipeline.has_audio_stream", return_value=False), \
                 mock.patch("app.clip.postprocess.finish_pipeline.burn_subtitle", side_effect=fake_burn), \
                 mock.patch("app.clip.postprocess.finish_pipeline.add_voiceover", side_effect=fake_voice):
                finalize_scoring_highlight(
                    output_path=output_path,
                    events=[{"is_highlight": True, "action_type": "dunk"}],
                    segment_count=1,
                    config={},
                )

            self.assertFalse(subtitle_config["auto_subtitle"])
            self.assertIn("强势暴扣直接点燃", str(subtitle_config["subtitle_text"]))


class ClipVoiceoverTest(unittest.TestCase):
    def test_add_voiceover_uses_windows_tts_and_audio_ducking(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            input_path = Path(tmp) / "source.mp4"
            input_path.write_bytes(b"video")
            output_path = Path(tmp) / "voiceover.mp4"
            commands: list[list[str]] = []

            def fake_subprocess_run(command: list[str], **_kwargs):
                commands.append(command)
                return mock.Mock(stdout="ok")

            def fake_ffmpeg(command: list[str]) -> None:
                commands.append(command)

            with mock.patch("app.clip.postprocess.voiceover.subprocess.run", side_effect=fake_subprocess_run), \
                 mock.patch("app.clip.postprocess.voiceover.run_ffmpeg", side_effect=fake_ffmpeg), \
                 mock.patch("app.clip.postprocess.voiceover.has_audio_stream", return_value=True), \
                 mock.patch("app.clip.postprocess.voiceover.video_meta", return_value={"duration": 6.0}), \
                 mock.patch("app.clip.postprocess.voiceover._probe_media_duration", return_value=1.8):
                add_voiceover(input_path, output_path, "为你生成本场得分集锦。", {})

            self.assertTrue(commands)
            self.assertIn("powershell", commands[0][0].lower())
            ffmpeg_command = commands[1]
            filter_complex = ffmpeg_command[ffmpeg_command.index("-filter_complex") + 1]
            self.assertIn("amix=inputs=2", filter_complex)
            self.assertIn("if(lt(t\\,2.000)", filter_complex)


if __name__ == "__main__":
    unittest.main()
