import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


class ServiceEnvLoaderTest(unittest.TestCase):
    def test_loads_dotenv_local_and_overrides_dotenv(self) -> None:
        from app.service_env import load_service_env

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / ".env").write_text("ROBOFLOW_API_KEY=base-key\nMODEL_NAME=base\n", encoding="utf-8")
            (root / ".env.local").write_text("ROBOFLOW_API_KEY=local-key\n", encoding="utf-8")

            with patch.dict(os.environ, {}, clear=False):
                os.environ.pop("ROBOFLOW_API_KEY", None)
                os.environ.pop("MODEL_NAME", None)

                loaded_paths = load_service_env(root)

                self.assertEqual("local-key", os.environ.get("ROBOFLOW_API_KEY"))
                self.assertEqual("base", os.environ.get("MODEL_NAME"))
                self.assertEqual([root / ".env", root / ".env.local"], loaded_paths)

    def test_ballshow_env_file_overrides_default_files(self) -> None:
        from app.service_env import load_service_env

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            override_file = root / "override.env"
            (root / ".env").write_text("ROBOFLOW_API_KEY=base-key\n", encoding="utf-8")
            (root / ".env.local").write_text("ROBOFLOW_API_KEY=local-key\n", encoding="utf-8")
            override_file.write_text("ROBOFLOW_API_KEY=override-key\n", encoding="utf-8")

            with patch.dict(os.environ, {"BALLSHOW_ENV_FILE": str(override_file)}, clear=False):
                os.environ.pop("ROBOFLOW_API_KEY", None)

                loaded_paths = load_service_env(root)

                self.assertEqual("override-key", os.environ.get("ROBOFLOW_API_KEY"))
                self.assertEqual(
                    [root / ".env", root / ".env.local", override_file],
                    loaded_paths,
                )


if __name__ == "__main__":
    unittest.main()
