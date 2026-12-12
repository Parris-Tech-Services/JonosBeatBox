import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("updater", Path(__file__).resolve().parents[1] / "tools/auto-update.py")
updater = importlib.util.module_from_spec(spec)
spec.loader.exec_module(updater)


class UpdateTests(unittest.TestCase):
    def setUp(self):
        self.commit = "a" * 40
        self.body = b"<html><body>BeatBox</body></html>"
        self.blob = hashlib.sha1(b"blob " + str(len(self.body)).encode() + b"\0" + self.body).hexdigest()

    def source(self, url):
        if url.endswith("/commits/main"):
            return json.dumps({"sha": self.commit}).encode()
        if "/contents/" in url:
            self.assertIn(self.commit, url)
            return json.dumps({"sha": self.blob, "type": "file"}).encode()
        self.assertIn(self.commit, url)
        return self.body

    def test_stages_exact_revision(self):
        with tempfile.TemporaryDirectory() as directory:
            path = updater.stage(directory, self.source)
            self.assertEqual(path.name, self.commit + ".html")
            self.assertEqual(path.read_bytes(), self.body)

    def test_tampered_response_does_not_change_existing_file(self):
        with tempfile.TemporaryDirectory() as directory:
            original = Path(directory) / (self.commit + ".html")
            original.write_bytes(b"existing")
            self.blob = "b" * 40
            with self.assertRaises(ValueError):
                updater.stage(directory, self.source)
            self.assertEqual(original.read_bytes(), b"existing")

    def test_network_failure_does_not_publish(self):
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaises(OSError):
                updater.stage(directory, lambda url: (_ for _ in ()).throw(OSError("offline")))
            self.assertEqual(list(Path(directory).iterdir()), [])


if __name__ == "__main__":
    unittest.main()
