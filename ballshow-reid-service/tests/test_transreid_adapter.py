import unittest
from pathlib import Path


class TransReIDAdapterPathTest(unittest.TestCase):
    def test_resolve_repo_path_joins_relative_path_to_repo_root(self) -> None:
        from app.adapters.transreid import _resolve_repo_path

        repo_root = Path("../TransReID-master_clean")
        resolved = _resolve_repo_path(repo_root, "pre_weight/vit_transreid_market.pth")

        self.assertEqual(
            str((repo_root / "pre_weight/vit_transreid_market.pth").resolve()),
            resolved,
        )

    def test_resolve_repo_path_keeps_absolute_path(self) -> None:
        from app.adapters.transreid import _resolve_repo_path

        absolute = Path("../TransReID-master_clean/pre_weight/vit_transreid_market.pth")

        self.assertEqual(str(absolute), _resolve_repo_path(Path("D:/tmp/repo"), str(absolute)))


if __name__ == "__main__":
    unittest.main()
