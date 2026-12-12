#!/usr/bin/env python3
"""Exercise the actual embedded launcher handler in an isolated loopback server."""
import functools
import http.client
import http.server
import pathlib
import re
import tempfile
import threading
import unittest

def load_handler():
    root=pathlib.Path(__file__).resolve().parents[1]
    source=(root/"setup-linux.sh").read_text()
    match=re.search(r"cat > [^\n]*launch\.py[^\n]*<<'PY'\n(.*?)\nPY\n",source,re.S)
    if not match: raise RuntimeError("Embedded launcher moved; update extraction")
    ns={"__name__":"beatbox_test"}
    exec(compile(match.group(1),"embedded-launch.py","exec"),ns)
    return ns["Handler"]

class ServerTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        root=pathlib.Path(self.tmp.name)
        for n in ("index.html","drum-tutor.html","beat-lab.html","private.txt"):
            (root/n).write_text(n)
        self.server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(load_handler(),directory=str(root)))
        self.worker=threading.Thread(target=self.server.serve_forever,daemon=True);self.worker.start()
        self.addCleanup(self.close_server)
    def close_server(self):
        self.server.shutdown();self.server.server_close();self.worker.join(2)
    def request(self,path,method="GET"):
        c=http.client.HTTPConnection("127.0.0.1",self.server.server_port,timeout=3)
        try:
            c.request(method,path);r=c.getresponse()
            return r.status,dict(r.getheaders()),r.read()
        finally:c.close()
    def test_pages(self):
        for p in ("/","/index.html","/drum-tutor.html","/beat-lab.html","/?lite=1"):
            with self.subTest(p=p):
                status,h,b=self.request(p);self.assertEqual(status,200);self.assertTrue(b)
                self.assertEqual(h["Cache-Control"],"no-store")
                self.assertIn("connect-src 'none'",h["Content-Security-Policy"])
                self.assertEqual(h["X-Content-Type-Options"],"nosniff")
    def test_blocked(self):
        for p in ("/private.txt","/../private.txt","/%2e%2e/private.txt","/tools/","/index.html/"):
            for method in ("GET","HEAD"):
                self.assertEqual(self.request(p,method)[0],404)
    def test_head(self):
        self.assertEqual(self.request("/index.html","HEAD")[2],b"")
    def test_port_conflict(self):
        with self.assertRaises(OSError):
            http.server.ThreadingHTTPServer(("127.0.0.1",self.server.server_port),load_handler())
    def test_loopback(self):
        self.assertEqual(self.server.server_address[0],"127.0.0.1")
if __name__=="__main__": unittest.main(verbosity=2)
