#!/usr/bin/env python3
import importlib.util
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('seed', Path(__file__).with_name('seed-kiosk-profile.py'))
s = importlib.util.module_from_spec(spec)
spec.loader.exec_module(s)


class Tests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.p = Path(self.tmp.name).resolve()

    def test_dry_run(self):
        self.assertEqual(s.seed(self.p), 'CHANGE_REQUIRED')
        self.assertEqual(list(self.p.iterdir()), [])

    def test_write_idempotent(self):
        self.assertEqual(s.seed(self.p, True), 'CONFIGURED')
        self.assertEqual(s.seed(self.p, True), 'ALREADY_CONFIGURED')
        self.assertEqual((self.p / 'user.js').stat().st_mode & 0o777, 0o600)

    def test_existing_preserved_backup(self):
        old = 'user_pref("example", true);\n'
        (self.p / 'user.js').write_text(old)
        s.seed(self.p, True)
        self.assertTrue((self.p / 'user.js').read_text().startswith(old))
        self.assertEqual((self.p / 'user.js.before-beatbox-startup').read_text(), old)
        self.assertEqual(s.seed(self.p, True), 'ALREADY_CONFIGURED')

    def test_malformed(self):
        for value in (s.BEGIN, s.END, s.END + s.BEGIN, s.BLOCK * 2):
            with self.assertRaises(ValueError):
                s.render(value)

    def test_no_global_grant_or_update_disable(self):
        self.assertIn('user_pref("media.navigator.permission.disabled", false)', s.BLOCK)
        self.assertIn('user_pref("media.navigator.streams.fake", false)', s.BLOCK)
        self.assertNotIn('app.update', s.BLOCK)
        (self.p / 'permissions.sqlite').write_bytes(b'unchanged')
        s.seed(self.p, True)
        self.assertEqual((self.p / 'permissions.sqlite').read_bytes(), b'unchanged')

    def test_locked(self):
        (self.p / '.parentlock').symlink_to('missing')
        with self.assertRaises(ValueError):
            s.seed(self.p, True)

    def test_symlink(self):
        (self.p / 'user.js').symlink_to('elsewhere')
        with self.assertRaises(ValueError):
            s.seed(self.p, True)

    def test_hardlink(self):
        f = self.p / 'user.js'
        f.write_text('original')
        (self.p / 'other').hardlink_to(f)
        with self.assertRaises(ValueError):
            s.seed(self.p, True)
        self.assertEqual(f.read_text(), 'original')


if __name__ == '__main__':
    unittest.main(verbosity=2)
