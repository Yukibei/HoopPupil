import tempfile
import unittest
from pathlib import Path
from unittest import mock

from app.demo.scoring.highlight import _render_highlight_segments


class ClipScoringAudioRenderTest(unittest.TestCase):
    def test_render_highlight_segments_uses_ffmpeg_cut_and_concat_with_audio(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            video_path = Path(tmp) / "demo.mp4"
            video_path.write_bytes(b"demo")
            output_path = Path(tmp) / "highlight.mp4"
            commands: list[list[str]] = []

            def fake_run_ffmpeg(command: list[str]) -> None:
                commands.append(command)
                Path(command[-1]).write_bytes(b"ok")

            with mock.patch("app.demo.scoring.highlight.run_ffmpeg", side_effect=fake_run_ffmpeg):
                _render_highlight_segments(
                    str(video_path),
                    output_path,
                    [(1.0, 3.5), (5.2, 7.0)],
                )

            self.assertEqual(3, len(commands))
            first_cut = commands[0]
            second_cut = commands[1]
            concat_cmd = commands[2]

            self.assertIn("-ss", first_cut)
            self.assertIn("-to", first_cut)
            self.assertIn("-c:a", first_cut)
            self.assertIn("aac", first_cut)
            self.assertTrue(any(str(video_path) == item for item in first_cut))
            self.assertIn("-c:a", second_cut)
            self.assertIn("aac", second_cut)
            self.assertIn("concat", concat_cmd)
            self.assertIn("-c:a", concat_cmd)
            self.assertTrue(output_path.exists())


if __name__ == "__main__":
    unittest.main()
