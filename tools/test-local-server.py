#!/usr/bin/env python3
"""Exercise the actual embedded launcher handler and lifecycle on disposable loopback ports."""
import functools
import hashlib
import http.client
import http.server
import pathlib
import re
import socket
import tempfile
import threading
import unittest
from unittest.mock import patch


def load_launcher():
    root = pathlib.Path(__file__).resolve().parents[1]
    source = (root / "setup-linux.sh").read_text()
    match = re.search(r"cat > [^\n]*launch\.py[^\n]*<<'PY'\n(.*?)\nPY\n", source, re.S)
    if not match:
        raise RuntimeError("Embedded launcher moved; update extraction")
    print("Embedded launcher SHA256:", hashlib.sha256(match.group(1).encode()).hexdigest())
    ns = {"__name__": "beatbox_test"}
    exec(compile(match.group(1), "embedded-launch.py", "exec"), ns)
    return ns


LAUNCHER = load_launcher()
HANDLER = LAUNCHER["Handler"]
PAGES = ("index.html", "drum-tutor.html", "beat-lab.html")


def request(port, path, method="GET"):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=3)
    try:
        c.request(method, path)
        r = c.getresponse()
        return r.status, dict(r.getheaders()), r.read()
    finally:
        c.close()


class ServerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = pathlib.Path(self.tmp.name)
        for name in (*PAGES, "private.txt"):
            (self.root / name).write_text(name)
        self.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(HANDLER, directory=str(self.root)))
        self.worker = threading.Thread(target=self.server.serve_forever, kwargs={"poll_interval": .02}, daemon=True)
        self.worker.start()
        self.addCleanup(self.close_server)

    def close_server(self):
        self.server.shutdown()
        self.server.server_close()
        self.worker.join(2)

    def request(self, path, method="GET"):
        return request(self.server.server_port, path, method)

    def test_pages_and_query(self):
        for path in ("/", "/index.html", "/drum-tutor.html", "/beat-lab.html", "/?lite=1&automic=1"):
            with self.subTest(path=path):
                status, headers, body = self.request(path)
                self.assertEqual(status, 200)
                self.assertEqual(body, (path.split("?")[0].lstrip("/") or "index.html").encode())
                self.assertEqual(headers["Cache-Control"], "no-store")
                self.assertIn("connect-src 'none'", headers["Content-Security-Policy"])
                self.assertIn("frame-ancestors 'none'", headers["Content-Security-Policy"])
                self.assertEqual(headers["X-Content-Type-Options"], "nosniff")
                self.assertEqual(headers["Referrer-Policy"], "no-referrer")
                self.assertNotIn("Access-Control-Allow-Origin", headers)

    def test_blocked_paths(self):
        paths = ("/private.txt", "/../private.txt", "/%2e%2e/private.txt", "/tools/", "/index.html/", "/%69ndex.html", "/private.txt?x=index.html", "/index.html%2f..%2fprivate.txt", "/update-status.json")
        for path in paths:
            for method in ("GET", "HEAD"):
                with self.subTest(path=path, method=method):
                    status, headers, body = self.request(path, method)
                    self.assertEqual(status, 404)
                    self.assertNotEqual(body, b"private.txt")
                    self.assertEqual(headers["Cache-Control"], "no-store")

    def test_head(self):
        for name in PAGES:
            status, headers, body = self.request("/" + name, "HEAD")
            self.assertEqual((status, body), (200, b""))
            self.assertEqual(int(headers["Content-Length"]), len(name))

    def test_unsupported_methods(self):
        for method in ("POST", "PUT", "DELETE", "OPTIONS", "TRACE"):
            with self.subTest(method=method):
                self.assertEqual(self.request("/index.html", method)[0], 501)
        self.assertEqual((self.root / "index.html").read_text(), "index.html")

    def test_port_conflict(self):
        with self.assertRaises(OSError):
            http.server.ThreadingHTTPServer(("127.0.0.1", self.server.server_port), HANDLER)

    def test_loopback(self):
        self.assertEqual(self.server.server_address[0], "127.0.0.1")

    def test_shutdown(self):
        port = self.server.server_port
        self.close_server()
        self.assertFalse(self.worker.is_alive())
        with socket.socket() as client:
            client.settimeout(1)
            self.assertNotEqual(client.connect_ex(("127.0.0.1", port)), 0)


class LauncherTests(unittest.TestCase):
    def exercise(self, results, windowed=False, failure=False):
        # Run actual main() with a disposable home/root, real HTTP server and fake Firefox.
        # Do not run the installer or launch a real browser.
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            (root / "index.html").write_text("fixture")
            created = []
            calls = []
            factory = http.server.ThreadingHTTPServer
            def new_server(address, handler):
                self.assertEqual(address[0], "127.0.0.1")
                server = factory((address[0], 0), handler)
                created.append(server)
                return server
            def firefox(command):
                calls.append(command)
                self.assertEqual(request(created[0].server_port, "/")[2], b"fixture")
                if failure:
                    raise OSError("fixture browser launch failure")
                return results[len(calls)-1]
            args = ["launch.py"] + (["--windowed"] if windowed else [])
            with patch.dict(LAUNCHER, {"ROOT": root, "PORT": 0}), patch("pathlib.Path.home", return_value=root), patch("http.server.ThreadingHTTPServer", side_effect=new_server), patch("subprocess.call", side_effect=firefox), patch("sys.argv", args), patch("time.sleep") as sleep:
                if failure:
                    with self.assertRaises(OSError):
                        LAUNCHER["main"]()
                else:
                    self.assertEqual(LAUNCHER["main"](), results[-1])
                self.assertEqual(sleep.call_count, max(0, len(calls)-1))
            self.assertEqual(len(created), 1)
            self.assertEqual(created[0].socket.fileno(), -1)
            self.assertEqual(len(calls), 1 if failure else len(results))
            self.assertEqual("--kiosk" in calls[0], not windowed)
            self.assertIn("--no-remote", calls[0])
            self.assertIn(str(root / ".local/share/jonos-beatbox/firefox"), calls[0])

    def test_clean_exit(self):
        self.exercise([0])

    def test_windowed(self):
        self.exercise([0], windowed=True)

    def test_bounded_retry(self):
        self.exercise([1, 1, 1])

    def test_retry_then_success(self):
        self.exercise([1, 0])

    def test_signal_exit(self):
        self.exercise([-15])

    def test_browser_launch_exception(self):
        self.exercise([], failure=True)


if __name__ == "__main__":
    unittest.main(verbosity=2)
