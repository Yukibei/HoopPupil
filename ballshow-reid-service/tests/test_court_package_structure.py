import unittest
from pathlib import Path


class CourtPackageStructureTest(unittest.TestCase):
    def test_court_root_file_count_stays_within_limit(self) -> None:
        court_root = Path(__file__).resolve().parents[1] / "app" / "court"
        root_files = [path.name for path in court_root.iterdir() if path.is_file()]

        self.assertLessEqual(
            len(root_files),
            8,
            msg=f"app/court 根目录文件过多: {len(root_files)} -> {sorted(root_files)}",
        )

    def test_court_support_file_count_stays_within_limit(self) -> None:
        support_root = Path(__file__).resolve().parents[1] / "app" / "court" / "support"
        support_files = [path.name for path in support_root.iterdir() if path.is_file()]

        self.assertLessEqual(
            len(support_files),
            8,
            msg=f"app/court/support 文件过多: {len(support_files)} -> {sorted(support_files)}",
        )


if __name__ == "__main__":
    unittest.main()