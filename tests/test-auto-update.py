import copy
import hashlib
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / 'tools' / 'auto-update.py'
if not SOURCE.exists():
    SOURCE = HERE / 'auto-update.py'
spec = importlib.util.spec_from_file_location('updater', SOURCE)
u = importlib.util.module_from_spec(spec)
spec.loader.exec_module(u)

class UpdateTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        baseline = self.root / 'releases' / '0-local-baseline'
        baseline.mkdir(parents=True)
        self.old = {n: b'<!doctype html><title>old</title>' for n in u.ASSETS}
        for n, data in self.old.items():
            (baseline / n).write_bytes(data)
        (baseline / 'release.json').write_text(json.dumps({'sequence': 0, 'files': self.metadata(self.old)}))
        (self.root / 'current').symlink_to('releases/0-local-baseline')
        (self.root / 'highest').write_text('0\n')
        self.calls = []

    def metadata(self, files):
        return {n: {'size': len(b), 'sha256': hashlib.sha256(b).hexdigest()} for n, b in files.items()}

    def release(self, seq=1):
        files = {n: f'<!doctype html><title>{seq} {n}</title>'.encode() for n in u.ASSETS}
        manifest = {'schema': 1, 'sequence': seq, 'commit': format(seq, '040x'), 'evidence': 'fixture', 'files': self.metadata(files)}
        return manifest, files

    def downloader(self, manifest, files, fail=None):
        def download(url, limit):
            self.calls.append(url)
            if url == u.CHANNEL:
                return json.dumps(manifest).encode()
            name = url.rsplit('/', 1)[-1]
            self.assertEqual(url, u.BASE + manifest['commit'] + '/' + name)
            if name == fail:
                raise OSError('offline')
            return files[name]
        return download

    def active(self, seq, files):
        dest, meta = u.current(self.root)
        self.assertEqual(meta['sequence'], seq)
        for name, data in files.items():
            self.assertEqual((dest / name).read_bytes(), data)

    def test_install(self):
        m, f = self.release()
        u.check_release(self.root, self.downloader(m, f))
        self.active(1, f)
        self.assertEqual(u.highest(self.root), 1)
        self.assertEqual(len(self.calls), len(u.ASSETS) + 1)

    def test_inactive_channel(self):
        m = {'schema': 1, 'sequence': 0, 'status': 'awaiting-first-verified-release'}
        self.assertIn('No stable', u.check_release(self.root, self.downloader(m, {})))
        self.active(0, self.old)

    def test_offline_second_asset(self):
        m, f = self.release()
        with self.assertRaises(OSError):
            u.check_release(self.root, self.downloader(m, f, 'drum-tutor.html'))
        self.active(0, self.old)
        self.assertEqual(len(list((self.root / 'releases').iterdir())), 1)

    def test_corrupt_asset(self):
        m, f = self.release()
        f['index.html'] += b'!'
        with self.assertRaises(ValueError):
            u.check_release(self.root, self.downloader(m, f))
        self.active(0, self.old)

    def test_wrong_hash_same_size(self):
        m, f = self.release()
        f['index.html'] = b'x' * len(f['index.html'])
        with self.assertRaises(ValueError):
            u.check_release(self.root, self.downloader(m, f))
        self.active(0, self.old)

    def test_allowlist(self):
        m, f = self.release()
        m['files']['../../etc/passwd'] = m['files']['index.html']
        with self.assertRaises(ValueError):
            u.check_release(self.root, self.downloader(m, f))
        self.active(0, self.old)
        self.assertEqual(len(self.calls), 1)

    def test_bad_commit(self):
        m, f = self.release()
        m['commit'] = '../main'
        with self.assertRaises(ValueError):
            u.check_release(self.root, self.downloader(m, f))
        self.active(0, self.old)

    def test_size_limit(self):
        m, f = self.release()
        m['files']['index.html']['size'] = u.LIMIT + 1
        with self.assertRaises(ValueError):
            u.check_release(self.root, self.downloader(m, f))
        self.active(0, self.old)

    def test_invalid_html(self):
        m, f = self.release()
        f['index.html'] = b'#!/bin/sh\nexit 0'
        m['files'] = self.metadata(f)
        with self.assertRaises(ValueError):
            u.check_release(self.root, self.downloader(m, f))
        self.active(0, self.old)

    def test_same_version_and_rollback(self):
        m, f = self.release()
        u.check_release(self.root, self.downloader(m, f))
        self.calls.clear()
        self.assertIn('No new', u.check_release(self.root, self.downloader(m, f)))
        self.assertEqual(self.calls, [u.CHANNEL])
        u.rollback(self.root)
        self.active(0, self.old)
        self.assertEqual(u.highest(self.root), 1)
        u.check_release(self.root, self.downloader(m, f))
        self.active(0, self.old)
        m2, f2 = self.release(2)
        u.check_release(self.root, self.downloader(m2, f2))
        self.active(2, f2)

    def test_interrupted_activation(self):
        m, f = self.release()
        dest = self.root / 'releases' / f"1-{m['commit']}"
        dest.mkdir()
        for name, data in f.items():
            (dest / name).write_bytes(data)
        (dest / 'release.json').write_text(json.dumps(m))
        u.check_release(self.root, self.downloader(m, f))
        self.active(1, f)
        self.assertEqual(self.calls, [u.CHANNEL])

    def test_tampered_rollback_refused(self):
        m, f = self.release()
        u.check_release(self.root, self.downloader(m, f))
        (self.root / 'releases' / '0-local-baseline' / 'index.html').write_bytes(b'corrupt')
        with self.assertRaises(ValueError):
            u.rollback(self.root)
        self.active(1, f)

if __name__ == '__main__':
    unittest.main(verbosity=2)
