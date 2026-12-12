import importlib.util
import json
import os
import pathlib
import tempfile
import time
import unittest

spec=importlib.util.spec_from_file_location("bridge",pathlib.Path(__file__).with_name("update-status.py"))
bridge=importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)

class StatusTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=pathlib.Path(self.tmp.name)
        dest=self.root/"releases"/"3-test"
        dest.mkdir(parents=True)
        (dest/"release.json").write_text('{"sequence":3}')
        (self.root/"current").symlink_to("releases/3-test")
        self.request=self.root/"request"
        self.request.write_bytes(b"0")
        os.utime(self.request,(0,0))
    def write(self,state,latest,age=0):
        (self.root/bridge.STATUS).write_text(json.dumps(dict(state=state,latest=latest,started_at=time.time()-age,checked_at=time.time()-age)))
    def status(self):
        return bridge.public_status(self.root,self.request)
    def test_unknown(self):
        self.assertEqual(self.status()["state"],"unknown")
        self.assertEqual(self.status()["installed"],3)
    def test_current(self):
        self.write("current",3)
        self.assertEqual(self.status()["state"],"current")
    def test_rollback(self):
        self.write("current",4)
        self.assertEqual(self.status()["state"],"rollback")
    def test_error_and_stale(self):
        self.write("checking",4,300)
        self.assertEqual(self.status()["state"],"error")
    def test_download(self):
        self.write("available",4)
        self.assertEqual(self.status()["state"],"available")
    def test_request(self):
        self.assertTrue(bridge.request_check(self.request))
        self.assertFalse(bridge.request_check(self.request))
        self.assertEqual(self.status()["state"],"queued")
    def test_symlink_refused(self):
        self.request.unlink()
        self.request.symlink_to("current/release.json")
        with self.assertRaises(OSError): bridge.request_check(self.request)
    def test_post_origin(self):
        self.assertTrue(bridge.allowed_post("127.0.0.1:8765",bridge.ORIGIN,"1","0"))
        for args in [("evil.test",bridge.ORIGIN,"1","0"),("127.0.0.1:8765","https://evil.test","1","0"),("127.0.0.1:8765",bridge.ORIGIN,"","0"),("127.0.0.1:8765",bridge.ORIGIN,"1","10")]:
            self.assertFalse(bridge.allowed_post(*args))
    def test_corrupt_status(self):
        (self.root/bridge.STATUS).write_text("invalid")
        self.assertEqual(self.status()["state"],"unknown")

if __name__=="__main__": unittest.main(verbosity=2)
