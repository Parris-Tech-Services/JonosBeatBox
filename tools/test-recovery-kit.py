#!/usr/bin/env python3
"""Native recovery-kit regression tests; all mutations are temporary fixtures."""
import hashlib
import importlib.util
import io
import json
import subprocess
import tarfile
import tempfile
import unittest
from pathlib import Path

spec=importlib.util.spec_from_file_location("recovery",Path(__file__).with_name("recovery-kit.py"))
r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)

class RecoveryTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name);self.repo=self.root/"repo";self.repo.mkdir()
        self.git("init","-q");self.git("config","user.name","Fixture");self.git("config","user.email","fixture@example.invalid")
        for name in r.REQUIRED:
            p=self.repo/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(name+"\n")
        self.git("add",".");self.git("commit","-qm","fixture");self.commit=self.git("rev-parse","HEAD").decode().strip()
        self.archive=self.root/"backup.tar.gz";self.sha=r.build(self.repo,self.commit,self.archive)
    def git(self,*args):
        return subprocess.check_output(["git","-C",str(self.repo),*args])
    def rewrite(self,change):
        out=self.root/"changed.tar.gz"
        with tarfile.open(self.archive,"r:gz") as source,tarfile.open(out,"w:gz") as target:
            for m in source:
                data=source.extractfile(m).read();m,data=change(m,data)
                m.size=len(data);target.addfile(m,io.BytesIO(data))
        return out
    def test_reproducible(self):
        other=self.root/"other-name.tar.gz";self.assertEqual(self.sha,r.build(self.repo,self.commit,other));self.assertEqual(self.archive.read_bytes(),other.read_bytes())
    def test_expected_identity(self):
        self.assertEqual(r.verify(self.archive,self.sha,self.commit)["commit"],self.commit)
        self.assertEqual(self.sha,hashlib.sha256(self.archive.read_bytes()).hexdigest())
    def test_wrong_sha(self):
        with self.assertRaises(ValueError):r.verify(self.archive,"0"*64)
    def test_wrong_commit(self):
        with self.assertRaises(ValueError):r.verify(self.archive,expected_commit="0"*40)
    def test_no_overwrite(self):
        with self.assertRaises(FileExistsError):r.build(self.repo,self.commit,self.archive)
        self.assertEqual(r.verify(self.archive,self.sha)["commit"],self.commit)
    def test_untracked_and_modified_ignored(self):
        (self.repo/"private.txt").write_text("not included");(self.repo/"index.html").write_text("modified")
        self.assertEqual(r.build(self.repo,self.commit,self.root/"clean.tar.gz"),self.sha)
    def test_noncommit_rejected(self):
        tree=self.git("rev-parse","HEAD^{tree}").decode().strip()
        with self.assertRaises(ValueError):r.snapshot(self.repo,tree)
    def test_missing_installer_payload(self):
        self.git("rm","audio-setup.sh");self.git("commit","-qm","missing payload")
        with self.assertRaises(ValueError):r.snapshot(self.repo,self.git("rev-parse","HEAD").decode().strip())
    def test_mode_tamper(self):
        def change(m,d):
            if m.name=="bundle/index.html":m.mode=0o755
            return m,d
        with self.assertRaises(ValueError):r.verify(self.rewrite(change))
    def test_privileged_mode(self):
        def change(m,d):
            if m.name=="bundle/index.html":m.mode=0o4755
            return m,d
        with self.assertRaises(ValueError):r.verify(self.rewrite(change))
    def test_data_tamper(self):
        with self.assertRaises(ValueError):r.verify(self.rewrite(lambda m,d:(m,d+b"x" if m.name=="bundle/index.html" else d)))
    def test_traversal(self):
        def change(m,d):
            if m.name=="bundle/index.html":m.name="bundle/../index.html"
            return m,d
        with self.assertRaises(ValueError):r.verify(self.rewrite(change))
    def test_duplicate_json(self):
        def change(m,d):
            if m.name=="bundle/RECOVERY-MANIFEST.json":d=d.replace(b'{',b'{"schema":2,',1)
            return m,d
        with self.assertRaises(ValueError):r.verify(self.rewrite(change))
    def test_missing_metadata(self):
        def change(m,d):
            if m.name=="bundle/RECOVERY-MANIFEST.json":m.name="bundle/docs/other.txt"
            return m,d
        with self.assertRaises(ValueError):r.verify(self.rewrite(change))
    def test_legacy_schema(self):
        def change(m,d):
            if m.name=="bundle/RECOVERY-MANIFEST.json":
                x=json.loads(d);x["schema"]=1
                for v in x["files"].values():v.pop("mode")
                d=json.dumps(x).encode()
            return m,d
        self.assertEqual(r.verify(self.rewrite(change))["schema"],1)
    def test_symlink_member(self):
        def change(m,d):
            if m.name=="bundle/index.html":m.type=tarfile.SYMTYPE;m.linkname="/etc/passwd";d=b""
            return m,d
        with self.assertRaises(ValueError):r.verify(self.rewrite(change))

if __name__=="__main__":unittest.main(verbosity=2)
