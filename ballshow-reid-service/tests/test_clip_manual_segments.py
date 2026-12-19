import tempfile
import unittest
from pathlib import Path
from unittest import mock

from app.clip.processor import VideoClipProcessor


class ClipManualSegmentsTest(unittest.TestCase):
    def test_trim_uses_explicit_segments_directly(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "demo.mp4"
            source.write_bytes(b"demo")
            output = Path(tmp) / "out" / "highlight.mp4"

            config = {
                "mode": "segments",
                "segments": [
                    {"start_sec": 0.0, "end_sec": 5.5},
                    {"start_sec": 5.2, "end_sec": 7.0},
                    {"start_sec": 12.0, "end_sec": 12.1},
                    {"start_sec": 14.0, "end_sec": 18.0},
                ],
            }

            with mock.patch("app.clip.processor.video_meta", return_value={"duration": 30.0}), \
                 mock.patch("app.clip.processor.run_ffmpeg") as run_ffmpeg:
                result = VideoClipProcessor().trim(source, output, config)

            self.assertEqual("clipping", result["phase"])
            self.assertEqual(str(output), result["output_path"])
            self.assertEqual(2, result["segment_count"])
            self.assertEqual(2, len(result["events"]))
            self.assertAlmostEqual(0.0, result["events"][0]["start_sec"])
            self.assertAlmostEqual(7.0, result["events"][0]["end_sec"])
            self.assertAlmostEqual(14.0, result["events"][1]["start_sec"])
            self.assertAlmostEqual(18.0, result["events"][1]["end_sec"])
            self.assertEqual(3, run_ffmpeg.call_count)

    def test_trim_supports_event_center_format(self) -> None:
        """工作室模式: time_sec + pre_sec + post_sec 应当推导为 [center-pre, center+post]。"""
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "demo.mp4"
            source.write_bytes(b"demo")
            output = Path(tmp) / "out" / "studio.mp4"

            config = {
                "mode": "segments",
                "segments": [
                    {"time_sec": 10.0, "pre_sec": 2.0, "post_sec": 1.5, "title": "三分"},
                    {"time_sec": 30.0, "pre_sec": 3.0, "post_sec": 2.0, "person_id": 23},
                ],
            }

            with mock.patch("app.clip.processor.video_meta", return_value={"duration": 60.0}), \
                 mock.patch("app.clip.processor.run_ffmpeg"):
                result = VideoClipProcessor().trim(source, output, config)

            self.assertEqual(2, result["segment_count"])
            # 第 1 段: 10 - 2 = 8.0, 10 + 1.5 = 11.5
            self.assertAlmostEqual(8.0, result["events"][0]["start_sec"])
            self.assertAlmostEqual(11.5, result["events"][0]["end_sec"])
            self.assertEqual("三分", result["events"][0]["title"])
            # 第 2 段: 30 - 3 = 27.0, 30 + 2 = 32.0
            self.assertAlmostEqual(27.0, result["events"][1]["start_sec"])
            self.assertAlmostEqual(32.0, result["events"][1]["end_sec"])
            self.assertEqual(23, result["events"][1]["person_id"])

    def test_trim_uses_default_pre_post_when_missing(self) -> None:
        """time_sec 提供但 pre/post 缺失时,使用默认 (2.0, 1.5)。"""
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "demo.mp4"
            source.write_bytes(b"demo")
            output = Path(tmp) / "out" / "default.mp4"

            config = {
                "mode": "segments",
                "segments": [{"time_sec": 20.0}],
            }

            with mock.patch("app.clip.processor.video_meta", return_value={"duration": 60.0}), \
                 mock.patch("app.clip.processor.run_ffmpeg"):
                result = VideoClipProcessor().trim(source, output, config)

            self.assertEqual(1, result["segment_count"])
            self.assertAlmostEqual(18.0, result["events"][0]["start_sec"])
            self.assertAlmostEqual(21.5, result["events"][0]["end_sec"])

    def test_trim_applies_speed_via_filter_complex(self) -> None:
        """speed != 1.0 时,ffmpeg 命令应包含 setpts + atempo filter。"""
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "demo.mp4"
            source.write_bytes(b"demo")
            output = Path(tmp) / "out" / "slowmo.mp4"

            config = {
                "mode": "segments",
                "segments": [
                    {"time_sec": 10.0, "pre_sec": 2.0, "post_sec": 2.0, "speed": 0.5},
                ],
            }

            with mock.patch("app.clip.processor.video_meta", return_value={"duration": 30.0}), \
                 mock.patch("app.clip.processor.run_ffmpeg") as run_ffmpeg:
                VideoClipProcessor().trim(source, output, config)

            # 第 1 个调用是切段(带 filter_complex),第 2 个调用是 concat
            self.assertEqual(2, run_ffmpeg.call_count)
            slowmo_cmd = run_ffmpeg.call_args_list[0][0][0]
            self.assertIn("-filter_complex", slowmo_cmd)
            filter_idx = slowmo_cmd.index("-filter_complex") + 1
            self.assertIn("setpts=", slowmo_cmd[filter_idx])
            self.assertIn("atempo=", slowmo_cmd[filter_idx])

    def test_trim_skips_filter_complex_for_normal_speed(self) -> None:
        """speed == 1.0 (默认) 时,ffmpeg 命令不应包含 filter_complex。"""
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "demo.mp4"
            source.write_bytes(b"demo")
            output = Path(tmp) / "out" / "normal.mp4"

            config = {
                "mode": "segments",
                "segments": [{"start_sec": 5.0, "end_sec": 10.0}],
            }

            with mock.patch("app.clip.processor.video_meta", return_value={"duration": 30.0}), \
                 mock.patch("app.clip.processor.run_ffmpeg") as run_ffmpeg:
                VideoClipProcessor().trim(source, output, config)

            normal_cmd = run_ffmpeg.call_args_list[0][0][0]
            self.assertNotIn("-filter_complex", normal_cmd)

    def test_trim_skips_bgm_when_key_is_none(self) -> None:
        """bgm='none' 不应触发 add_bgm 调用。"""
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "demo.mp4"
            source.write_bytes(b"demo")
            output = Path(tmp) / "out" / "no-bgm.mp4"

            config = {
                "mode": "segments",
                "bgm": "none",
                "segments": [{"start_sec": 5.0, "end_sec": 10.0}],
            }

            with mock.patch("app.clip.processor.video_meta", return_value={"duration": 30.0}), \
                 mock.patch("app.clip.processor.run_ffmpeg"), \
                 mock.patch("app.clip.audio.add_bgm") as add_bgm_mock:
                VideoClipProcessor().trim(source, output, config)

            add_bgm_mock.assert_not_called()

    def test_trim_invokes_add_bgm_when_preset_key_resolved(self) -> None:
        """bgm=preset_pump_01 + 文件存在时,应当调用 add_bgm 二次混音。"""
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "demo.mp4"
            source.write_bytes(b"demo")
            output = Path(tmp) / "out" / "with-bgm.mp4"

            config = {
                "mode": "segments",
                "bgm": "preset_pump_01",
                "bgm_volume": 0.8,
                "segments": [{"start_sec": 5.0, "end_sec": 10.0}],
            }

            from app.clip.music_library import MusicTrack
            fake_track = MusicTrack(
                title="upbeat", path=Path("/fake/upbeat.mp3"), source="preset"
            )

            with mock.patch("app.clip.processor.video_meta", return_value={"duration": 30.0}), \
                 mock.patch("app.clip.processor.run_ffmpeg"), \
                 mock.patch("app.clip.music_library.resolve_bgm_track", return_value=fake_track), \
                 mock.patch("app.clip.audio.add_bgm") as add_bgm_mock:
                VideoClipProcessor().trim(source, output, config)

            add_bgm_mock.assert_called_once()
            # 验证传给 add_bgm 的 config:bgm key 透传 + 音量已转为百分比
            _, _, bgm_config = add_bgm_mock.call_args[0]
            self.assertEqual("preset_pump_01", bgm_config["bgm"])
            self.assertEqual(80, bgm_config["bgm_volume"])

    def test_trim_skips_bgm_when_track_unresolvable(self) -> None:
        """bgm key 提供但 music_library 解析不到文件时,降级跳过混音不报错。"""
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "demo.mp4"
            source.write_bytes(b"demo")
            output = Path(tmp) / "out" / "missing-bgm.mp4"

            config = {
                "mode": "segments",
                "bgm": "preset_unknown_99",
                "segments": [{"start_sec": 5.0, "end_sec": 10.0}],
            }

            with mock.patch("app.clip.processor.video_meta", return_value={"duration": 30.0}), \
                 mock.patch("app.clip.processor.run_ffmpeg"), \
                 mock.patch("app.clip.music_library.resolve_bgm_track", return_value=None), \
                 mock.patch("app.clip.audio.add_bgm") as add_bgm_mock:
                result = VideoClipProcessor().trim(source, output, config)

            add_bgm_mock.assert_not_called()
            self.assertEqual("clipping", result["phase"])  # 不阻塞合成


if __name__ == "__main__":
    unittest.main()
