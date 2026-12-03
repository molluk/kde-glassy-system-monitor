import importlib.util
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location("journal_snapshot", Path(__file__).resolve().parents[1] / "package/contents/scripts/journal_snapshot.py")
J = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(J)


class JournalSnapshotTest(unittest.TestCase):
    def test_windows(self):
        self.assertEqual(J.window(1259), (600, 1200))
        self.assertEqual(J.window(1800), (1200, 1800))
        self.assertEqual(J.command(600, 1200)[-2:], ["--since=@600", "--until=@1199.999999"])

    def test_retention_and_unrelated_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)
            old = path / J.filename(0, 600)
            new = path / J.filename(600, 1200)
            other = path / "unrelated.log"
            for f in (old, new, other):
                f.write_text("x")
            os.utime(old, (100, 100))
            os.utime(new, (101, 101))
            os.utime(other, (0, 0))
            symlink = path / J.filename(1200, 1800)
            symlink.symlink_to(other)
            J.prune(path, 1900)
            self.assertFalse(old.exists())
            self.assertTrue(new.exists())
            self.assertTrue(other.exists())
            self.assertTrue(symlink.is_symlink())

    def test_snapshot_once_and_permissions(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "journal"
            with patch.object(J, "command", return_value=["/bin/sh", "-c", "printf 'event\\n'"]):
                self.assertTrue(J.run(path, 1259))
                self.assertFalse(J.run(path, 1259))
            files = list(path.glob("*.log"))
            self.assertEqual(len(files), 1)
            self.assertIn("event", files[0].read_text())
            self.assertEqual(files[0].stat().st_mode & 0o777, 0o600)
            self.assertEqual(path.stat().st_mode & 0o777, 0o700)

    def test_truncation_is_explicit(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)
            with patch.object(J, "command", return_value=["/bin/sh", "-c", "printf 'abcdefghij'"]):
                self.assertTrue(J.run(path, 1259, max_bytes=4))
            result = next(path.glob("*.log")).read_text()
            self.assertIn("abcd", result)
            self.assertIn("TRUNCATED", result)
            self.assertNotIn("efghij", result)

    def test_old_interrupted_temp_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)
            old = path / ".snapshot-abcdefgh"
            old.write_text("partial")
            os.utime(old, (100, 100))
            J.prune(path, 1900)
            self.assertFalse(old.exists())

    def test_managed_collection_and_cleanup(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)
            old = path / J.filename(0, 600)
            old.write_text("old")
            os.utime(old, (100, 100))
            with patch.object(J, "capture", return_value=True) as capture:
                self.assertFalse(J.run(path, 1900, managed=True))
                self.assertFalse(old.exists())
                capture.assert_not_called()
                J.set_enabled(path, True)
                self.assertTrue(J.enabled(path))
                self.assertTrue(J.run(path, 1900, managed=True))
                capture.assert_called_once()
                J.set_enabled(path, False)
                self.assertFalse(J.enabled(path))
                self.assertFalse(J.run(path, 2500, managed=True))
                capture.assert_called_once()

    def test_error_does_not_publish(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)
            with patch.object(J, "command", return_value=["/bin/sh", "-c", "exit 4"]):
                with self.assertRaises(RuntimeError):
                    J.run(path, 1259)
            self.assertEqual(list(path.glob("*.log")), [])
            self.assertEqual(list(path.glob(".snapshot-*")), [])


if __name__ == "__main__":
    unittest.main()
