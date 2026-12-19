import tempfile
import unittest
from pathlib import Path
from unittest import mock

from app.clip.music_library import MusicTrack, resolve_bgm_track


class ClipAudioLibraryTest(unittest.TestCase):
    def test_resolve_bgm_track_prefers_explicit_path(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bgm_path = Path(tmp) / "custom.mp3"
            bgm_path.write_bytes(b"music")

            track = resolve_bgm_track({"bgm_path": str(bgm_path)})

            self.assertEqual(
                MusicTrack(title="custom", path=bgm_path, source="explicit"),
                track,
            )

    def test_resolve_bgm_track_uses_track_name_from_library(self) -> None:
        track_a = MusicTrack(title="alpha", path=Path("alpha.mp3"), source="library")
        track_b = MusicTrack(title="beta", path=Path("beta.mp3"), source="library")

        with mock.patch(
            "app.clip.music_library.list_library_tracks",
            side_effect=[[track_a, track_b], [track_a, track_b]],
        ):
            track = resolve_bgm_track(
                {
                    "music_source": "library",
                    "music_track": "beta",
                }
            )

        self.assertEqual(track_b, track)

    def test_resolve_bgm_track_falls_back_to_style_hash_pick(self) -> None:
        track_a = MusicTrack(title="m5001", path=Path("m5001.mp3"), source="library")
        track_b = MusicTrack(title="m5002", path=Path("m5002.mp3"), source="library")

        with mock.patch(
            "app.clip.music_library.list_library_tracks",
            side_effect=[[track_a, track_b], [track_a, track_b]],
        ):
            track = resolve_bgm_track(
                {
                    "music_source": "library",
                    "music_style": "electronic",
                }
            )

        self.assertIn(track, {track_a, track_b})

    def test_resolve_bgm_track_prefers_library_for_default_ai_source(self) -> None:
        library_track = MusicTrack(title="library-song", path=Path("library.mp3"), source="library")
        preset_track = MusicTrack(title="upbeat", path=Path("upbeat.mp3"), source="preset")

        with mock.patch(
            "app.clip.music_library.list_library_tracks",
            side_effect=[[library_track], [library_track, preset_track]],
        ):
            track = resolve_bgm_track(
                {
                    "music_source": "ai",
                    "music_style": "upbeat",
                }
            )

        self.assertEqual(library_track, track)


if __name__ == "__main__":
    unittest.main()
