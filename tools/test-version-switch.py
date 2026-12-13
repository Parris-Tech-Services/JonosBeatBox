"""Native fixture tests against the actual updater; never touch installed files."""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest


def load(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name + ".py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


u, v, bridge = load("auto-update"), load("version-switch"), load("update-status")


class VersionTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        (self.root / "releases").mkdir()
        self.old = self.release(2, "a")
        self.new = self.release(3, "b")
        (self.root / "current").symlink_to(Path("releases") / self.new.name)
        (self.root / "highest").write_text("3\n")
        self.request = self.root / "request"
        self.request.write_bytes(b"")
        os.utime(self.request, (0, 0))
        self.prefs = self.root / "preferences.json"
        self.prefs.write_text('{"theme":"dark"}')

    def release(self, sequence, char):
        commit = char * 40
        dest = self.root / "releases" / f"{sequence}-{commit}"
        dest.mkdir()
        files = {}
        for name in u.ASSETS:
            data = f'<!doctype html><script>const APP_VERSION="1.0.{sequence}";</script>'.encode()
            (dest / name).write_bytes(data)
            files[name] = {"size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
        (dest / "release.json").write_text(json.dumps({"schema": 1, "sequence": sequence, "commit": commit, "files": files, "evidence": "fixture"}))
        return dest

    def test_catalog(self):
        c = v.catalog(u, self.root)
        self.assertEqual(c["installed"], 3)
        self.assertEqual(c["releases"], [{"sequence": 3, "version": "1.0.3"}, {"sequence": 2, "version": "1.0.2"}])

    def test_select_preserves_floor_and_preferences(self):
        c = v.switch(u, self.root, "select:2")
        self.assertEqual((c["installed"], c["pinned"]), (2, 2))
        self.assertEqual(u.highest(self.root), 3)
        self.assertEqual(self.prefs.read_text(), '{"theme":"dark"}')
        self.assertEqual((self.root / "current").resolve(), self.old)

    def test_resume(self):
        v.switch(u, self.root, "select:2")
        c = v.switch(u, self.root, "resume")
        self.assertEqual((c["installed"], c["pinned"]), (3, None))
        self.assertEqual(u.highest(self.root), 3)

    def test_pinned_service_never_contacts_network(self):
        v.switch(u, self.root, "select:2")
        def forbidden(*args):
            self.fail("Pinned release must not fetch the stable channel")
        bridge.run_check(u, self.root, download=forbidden, versions=v, version_request=self.request)
        self.assertEqual(bridge.public_status(self.root, self.request)["state"], "pinned")
        self.assertEqual(u.current(self.root)[1]["sequence"], 2)

    def test_resume_can_install_newer_stable_release(self):
        v.switch(u, self.root, "select:2")
        v.switch(u, self.root, "resume")
        future = self.release(4, "c")
        manifest = (future / "release.json").read_bytes()
        def download(url, limit):
            self.assertEqual(url, u.CHANNEL)
            return manifest
        bridge.run_check(u, self.root, download=download, versions=v, version_request=self.request)
        self.assertEqual(u.current(self.root)[1]["sequence"], 4)
        self.assertEqual(bridge.public_status(self.root, self.request)["state"], "ready")

    def test_corrupt_release_excluded(self):
        (self.old / "beat-lab.html").write_text("bad")
        self.assertEqual(list(v.retained(u, self.root)), [3])
        with self.assertRaises(ValueError):
            v.switch(u, self.root, "select:2")
        self.assertEqual(u.current(self.root)[1]["sequence"], 3)

    def test_unactivated_release_excluded(self):
        self.release(4, "c")
        self.assertNotIn(4, v.retained(u, self.root))

    def test_duplicate_sequence_excluded(self):
        self.release(2, "d")
        self.assertNotIn(2, v.retained(u, self.root))

    def test_symlink_asset_excluded(self):
        file = self.old / "index.html"
        file.unlink()
        file.symlink_to(self.new / "index.html")
        self.assertNotIn(2, v.retained(u, self.root))

    def test_invalid_selection_rejected(self):
        for action in ("select:0", "select:999", "../../etc/passwd", "resume:evil"):
            with self.subTest(action=action), self.assertRaises(ValueError):
                v.switch(u, self.root, action)

    def test_corrupt_policy_fails_closed(self):
        (self.root / v.POLICY).write_text("corrupt")
        def forbidden(*args):
            self.fail("Corrupt policy must not resume automatic updates")
        with self.assertRaises(ValueError):
            bridge.run_check(u, self.root, download=forbidden, versions=v, version_request=self.request)
        self.assertEqual(bridge.public_status(self.root, self.request)["state"], "error")

    def test_request_and_cooldown(self):
        nonce = "a" * 24
        self.assertTrue(v.queue(self.request, "select:2:" + nonce))
        self.assertFalse(v.queue(self.request, "resume:" + "b" * 24))
        v.consume_locked(u, self.root, self.request)
        self.assertEqual(v.result(self.root), {"nonce": nonce, "state": "done"})
        self.assertIsNone(v.consume_locked(u, self.root, self.request))
        self.assertEqual(u.current(self.root)[1]["sequence"], 2)

    def test_bad_request_recorded(self):
        nonce = "e" * 24
        v.queue(self.request, "select:999:" + nonce)
        v.consume_locked(u, self.root, self.request)
        self.assertEqual(v.result(self.root), {"nonce": nonce, "state": "error"})
        self.assertEqual(u.current(self.root)[1]["sequence"], 3)

    def test_cross_origin_and_payload_rejection(self):
        action = "select:2:" + "a" * 24
        self.assertTrue(v.check_allowed("127.0.0.1:8765", v.ORIGIN, action, "0"))
        for host, origin, value, length in (("evil.test", v.ORIGIN, action, "0"), ("127.0.0.1:8765", "https://evil.test", action, "0"), ("127.0.0.1:8765", v.ORIGIN, "https://evil.test", "0"), ("127.0.0.1:8765", v.ORIGIN, action, "10")):
            self.assertFalse(v.check_allowed(host, origin, value, length))

    def test_marker_symlink_rejected(self):
        self.request.unlink()
        self.request.symlink_to(self.prefs)
        with self.assertRaises(OSError):
            v.queue(self.request, "resume:" + "a" * 24)


if __name__ == "__main__":
    unittest.main(verbosity=2)
