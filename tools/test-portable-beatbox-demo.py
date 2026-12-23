#!/usr/bin/env python3
"""Native offline staging and HTTP checks. Never perform a real shutdown."""
import functools
import hashlib
import http.client
import json
import time
import http.server
import importlib.util
from pathlib import Path
import subprocess
import tempfile
import threading
import types
import unittest
from unittest.mock import patch

HERE = Path(__file__).resolve().parent

def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m

demo = load("demo", HERE / "portable-beatbox-demo.py")
asus = load("asus", HERE / "asus-maintenance-candidate.py")

class TestMaintenance(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.source = self.root / "source"
        (self.source / "assets/production-art").mkdir(parents=True)
        for p in demo.PAGES:
            (self.source / p).write_text("<html><body>BeatBox</body></html>")
        (self.source / "assets/production-art/demo.webp").write_bytes(b"asset")
        (self.source / "wallpaper.png").write_bytes(b"original-art")

    def server(self, handler, directory):
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(handler, directory=str(directory)))
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        def stop():
            server.shutdown()
            worker.join()
            server.server_close()
        self.addCleanup(stop)
        return server.server_port

    def request(self, port, method, path, headers):
        conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
        try:
            conn.request(method, path, headers=headers)
            r = conn.getresponse()
            return r.status, r.read()
        finally:
            conn.close()

    def test_install_isolated_and_reinstall(self):
        base = self.root / "demo"
        demo.install(self.source, base, desktop=False)
        profile = base / "profile/user.js"
        profile.write_text(profile.read_text() + 'user_pref("test.preserve", true);\n')
        demo.install(self.source, base, desktop=False)
        self.assertIn("test.preserve", profile.read_text())
        self.assertIn("127.0.0.1:8766", profile.read_text())
        self.assertTrue(list(base.glob("site-backup-*")))
        self.assertFalse("media.navigator.permission.disabled" in profile.read_text())

    def test_demo_http(self):
        site = self.root / "site"
        demo.copy_site(self.source, site)
        port = self.server(demo.Handler, site)
        headers = {"Host":"127.0.0.1:8766"}
        self.assertEqual(self.request(port, "GET", "/?lite=1", headers)[0], 200)
        self.assertEqual(self.request(port, "HEAD", "/drum-tutor.html", headers), (200, b""))
        self.assertEqual(self.request(port, "GET", "/assets/production-art/demo.webp", headers)[1], b"asset")
        self.assertEqual(self.request(port, "GET", "/assets/production-art/", headers)[0], 404)
        self.assertEqual(self.request(port, "GET", "/%2e%2e/profile/user.js", headers)[0], 404)
        self.assertEqual(self.request(port, "GET", "/", {"Host":"other.example"})[0], 404)
        self.assertEqual(self.request(port, "POST", "/shutdown", headers)[0], 501)

    def test_demo_refuses_shutdown_source(self):
        (self.source / "index.html").write_text('<button id="bb-shutdown">No</button>')
        with self.assertRaises(ValueError):
            demo.copy_site(self.source, self.root / "site")

    def test_real_repo_stage(self):
        output = self.root / "candidate"
        hashes = asus.stage(HERE.parent, output)
        self.assertEqual(hashes["wallpaper.png"], hashes["plymouth/jonos-beatbox/background.png"])
        cfg = (output / "plymouth/jonos-beatbox/jonos-beatbox.plymouth").read_text()
        self.assertIn("ModuleName=two-step", cfg)
        self.assertIn("UseProgressBar=true", cfg)
        self.assertNotIn("ModuleName =", cfg)
        self.assertIn("set_fraction", (output / "splash.py").read_text())
        for n in ["desktop-session.sh","99_zz_jonos_beatbox_timeout"]:
            subprocess.run(["bash", "-n", str(output/n)], check=True)
        for n,h in hashes.items():
            self.assertEqual(hashlib.sha256((output/n).read_bytes()).hexdigest(), h)
        self.assertFalse(list(output.rglob("*.rules")))
        with self.assertRaises(ValueError):
            asus.stage(HERE.parent, output)

    def test_power_route(self):
        servermod = types.ModuleType("server_candidate")
        exec(compile(asus.SERVER, "serve.py", "exec"), servermod.__dict__)
        headers = {"Host":servermod.HOST, "Origin":servermod.ORIGIN, "X-BeatBox-Action":servermod.TOKEN, "Content-Length":"0"}
        port = self.server(servermod.Handler, self.source)
        with patch.object(servermod,"poweroff",return_value=True) as power:
            status,body = self.request(port,"GET","/",{"Host":servermod.HOST})
            self.assertEqual(status,200)
            self.assertIn(servermod.TOKEN.encode(),body)
            self.assertEqual(self.request(port,"GET","/shutdown",headers)[0],404)
            self.assertEqual(self.request(port,"POST","/shutdown",{"Host":servermod.HOST})[0],403)
            self.assertEqual(self.request(port,"POST","/shutdown",{**headers,"Origin":"http://other.example"})[0],403)
            self.assertEqual(self.request(port,"POST","/shutdown",{**headers,"X-BeatBox-Action":"wrong"})[0],403)
            power.assert_not_called()
            self.assertEqual(self.request(port,"POST","/shutdown",headers)[0],200)
            power.assert_called_once_with()
        with patch.object(servermod,"poweroff",return_value=False):
            self.assertEqual(self.request(port,"POST","/shutdown",headers)[0],503)

    def test_power_policy_denied(self):
        servermod = types.ModuleType("server_candidate")
        exec(compile(asus.SERVER, "serve.py", "exec"), servermod.__dict__)
        with patch.object(servermod.subprocess,"run",return_value=types.SimpleNamespace(returncode=0,stdout='s "challenge"')) as run:
            self.assertFalse(servermod.poweroff())
            run.assert_called_once()
            self.assertEqual(run.call_args.args[0][-1],"CanPowerOff")


    def test_update_service_verified_payload_and_rollback(self):
        base = self.root / "demo"
        # Valid app pages required by the shared verifier.
        for name in demo.PAGES:
            (self.source / name).write_text("<!doctype html><html><body>baseline</body></html>")
        demo.install(self.source, base, desktop=False)
        payload = {name: ("<!doctype html><html><body>new " + name + "</body></html>").encode() for name in demo.PAGES}
        def manifest(seq):
            return {"schema":1,"sequence":seq,"commit":str(seq)*40,"evidence":"fixture",
                    "files":{n:{"size":len(v),"sha256":hashlib.sha256(v).hexdigest()} for n,v in payload.items()}}
        m=manifest(1)
        calls=[]
        def download(url,limit):
            calls.append(url)
            if url.endswith("main/updates/stable.json"):return json.dumps(m).encode()
            if url.endswith("/"+m["commit"]+"/"+url.rsplit("/",1)[-1]):
                return payload[url.rsplit("/",1)[-1]]
            raise ValueError("unexpected URL")
        service=demo.Updates(base, download)
        class LocalHandler(demo.Handler):
            updates=service
        port=self.server(LocalHandler,base/"site")
        host={"Host":"127.0.0.1:8766"}
        good={**host,"Origin":"http://127.0.0.1:8766","X-BeatBox-Update":"1"}
        self.assertEqual(self.request(port,"POST","/update-check",host)[0],403)
        self.assertEqual(self.request(port,"POST","/update-check",{**good,"Origin":"http://other.example"})[0],403)
        self.assertEqual(calls,[])
        self.assertEqual(self.request(port,"POST","/update-check",good)[0],202)
        for _ in range(200):
            if not service.busy:break
            time.sleep(.01)
        self.assertEqual(service.status()["installed"],1)
        self.assertEqual(service.status()["state"],"ready")
        self.assertEqual(self.request(port,"GET","/",host)[1],payload["index.html"])
        self.assertEqual(json.loads(self.request(port,"GET","/update-versions.json",host)[1])["releases"][0]["sequence"],1)
        # A bad update must leave the currently verified pages active.
        m=manifest(2)
        m["files"]["index.html"]["sha256"]="0"*64
        self.assertEqual(self.request(port,"POST","/update-check",good)[0],202)
        for _ in range(200):
            if not service.busy:break
            time.sleep(.01)
        self.assertEqual(service.status()["state"],"error")
        self.assertEqual(service.status()["installed"],1)
        self.assertEqual(self.request(port,"GET","/index.html",host)[1],payload["index.html"])
        v={**host,"Origin":good["Origin"],"X-BeatBox-Version":"select:1:"+"a"*24}
        self.assertEqual(self.request(port,"POST","/update-version",v)[0],202)
        self.assertEqual(service.catalog()["pinned"],1)
        self.assertEqual(service.catalog()["result"]["state"],"done")
        self.assertEqual(self.request(port,"POST","/shutdown",good)[0],403)
        self.assertEqual(self.request(port,"GET","/managed/current/release.json",host)[0],404)

if __name__ == "__main__":
    unittest.main()
