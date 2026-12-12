import importlib.util
from pathlib import Path
import subprocess
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("updater", Path(__file__).resolve().parents[1] / "tools/auto-update.py")
updater = importlib.util.module_from_spec(spec)
spec.loader.exec_module(updater)


class UpdateTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.repo = self.root / "repository"
        self.repo.mkdir()
        self.run_git("init", "-b", "main", "--quiet")
        self.run_git("config", "user.name", "Test")
        self.run_git("config", "user.email", "test@example.invalid")
        self.body = b"<html><body>BeatBox</body></html>"
        (self.repo / "index.html").write_bytes(self.body)
        self.run_git("add", "index.html")
        self.run_git("commit", "--quiet", "-m", "fixture")
        self.commit = self.run_git("rev-parse", "HEAD").decode().strip()

    def run_git(self, *args):
        return subprocess.run(["git", "-C", str(self.repo), *args], check=True, stdout=subprocess.PIPE).stdout

    def test_stages_exact_revision(self):
        path = updater.stage(self.root / "stage", str(self.repo))
        self.assertEqual(path.name, self.commit + ".html")
        self.assertEqual(path.read_bytes(), self.body)

    def test_incomplete_html_does_not_publish(self):
        (self.repo / "index.html").write_bytes(b"broken")
        self.run_git("commit", "--quiet", "-am", "broken fixture")
        with self.assertRaises(ValueError):
            updater.stage(self.root / "stage", str(self.repo))
        self.assertFalse((self.root / "stage").exists())

    def test_unreachable_repository_does_not_publish(self):
        with self.assertRaises(subprocess.CalledProcessError):
            updater.stage(self.root / "stage", str(self.root / "missing"))
        self.assertFalse((self.root / "stage").exists())


if __name__ == "__main__":
    unittest.main()
