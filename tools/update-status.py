#!/usr/bin/env python3
"""Local status bridge for the existing restricted app updater.
Not a second installer. No shell commands or browser-supplied download URLs.
"""
import fcntl
import importlib.util
import json
import os
import pathlib
import stat
import sys
import time

ROOT = pathlib.Path("/opt/jonos-beatbox/managed")
REQUEST = pathlib.Path("/var/lib/jonos-beatbox-update/request")
STATUS = "update-status.json"
ORIGIN = "http://127.0.0.1:8765"

def read_json(path):
    with path.open("rb") as f:
        data = f.read(65537)
    if len(data) > 65536:
        raise ValueError("Oversized status")
    return json.loads(data)

def active(root):
    releases = (root / "releases").resolve()
    current = (root / "current").resolve(strict=True)
    if current.parent != releases:
        raise ValueError("Invalid active release")
    n = read_json(current / "release.json").get("sequence")
    if type(n) is not int or n < 0:
        raise ValueError("Invalid installed sequence")
    return n

def public_status(root=ROOT, request=REQUEST):
    try:
        installed = active(root)
        try:
            s = read_json(root / STATUS)
            state = s.get("state", "unknown")
            latest = s.get("latest")
            checked = s.get("checked_at", 0)
            started = s.get("started_at", 0)
            if type(checked) not in (float, int) or checked < 0:
                checked = 0
            if type(started) not in (float, int) or started < 0:
                started = 0
            if type(latest) is not int or latest < 0:
                latest = None
            if state not in ("checking", "available", "ready", "current", "rollback", "error", "inactive", "pinned"):
                state = "unknown"
            if state in ("checking", "available") and time.time() - started > 210:
                state = "error"
            if state in ("current", "ready") and installed != latest:
                state = "rollback" if latest is not None and installed < latest else "unknown"
        except (OSError, ValueError, TypeError, AttributeError):
            state, latest, checked, started = "unknown", None, 0, 0
        try:
            if request.stat().st_mtime > max(started, checked) and time.time() - request.stat().st_mtime < 210:
                state = "queued"
        except OSError:
            pass
        return dict(state=state, installed=installed, latest=latest, checked_at=checked)
    except (OSError, ValueError, TypeError, AttributeError):
        return dict(state="unavailable", installed=None, latest=None, checked_at=0)

def request_check(path=REQUEST, now=None):
    """Touch one pre-provisioned regular file; no arbitrary paths from HTTP."""
    now = time.time() if now is None else now
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        st = os.fstat(fd)
        if not stat.S_ISREG(st.st_mode) or st.st_nlink != 1:
            raise ValueError("Invalid request marker")
        if now - st.st_mtime < 30:
            return False
        # Open for writing only after the cooldown. A write-close notification
        # alone can trigger a systemd path unit, even without changed contents.
        out = os.open(path, os.O_WRONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
        try:
            other = os.fstat(out)
            if (other.st_dev, other.st_ino) != (st.st_dev, st.st_ino):
                raise ValueError("Request marker changed")
            os.write(out, b"1")
            os.ftruncate(out, 1)
            # A write updates mtime without requiring ownership of the root-owned marker.
        finally:
            os.close(out)
        return True
    finally:
        os.close(fd)


def allowed_post(host, origin, marker, length):
    return host == "127.0.0.1:8765" and origin == ORIGIN and marker == "1" and length in (None, "0")

class UpdateRoutes:
    """Mixin before SimpleHTTPRequestHandler. Serve only two fixed routes."""
    update_root = ROOT
    update_request = REQUEST

    def update_json(self, payload, code=200):
        data = json.dumps(payload, allow_nan=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/update-status.json":
            if self.headers.get("Host") != "127.0.0.1:8765":
                self.send_error(403)
                return
            self.update_json(public_status(self.update_root, self.update_request))
            return
        super().do_GET()

    def do_POST(self):
        if self.path != "/update-check":
            self.send_error(404)
            return
        if self.headers.get("Transfer-Encoding") or not allowed_post(
                self.headers.get("Host"), self.headers.get("Origin"),
                self.headers.get("X-BeatBox-Update"), self.headers.get("Content-Length")):
            self.send_error(403)
            return
        try:
            request_check(self.update_request)
        except (OSError, ValueError):
            self.update_json({"state": "unavailable"}, 503)
            return
        self.update_json({"state": "queued"}, 202)

def run_check(updater, root=ROOT, download=None, versions=None, version_request=None):
    """Called by the existing oneshot service, under its unprivileged account."""
    latest = None
    started = time.time()
    def save(state, checked=0):
        updater.atomic_text(root / STATUS, json.dumps(dict(
            state=state, latest=latest, started_at=started, checked_at=checked)) + "\n")
    with (root / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        before = active(root)
        save("checking")
        if versions is not None:
            try:
                versions.consume_locked(updater, root, version_request or versions.REQUEST)
                if versions.policy(root) is not None:
                    save("pinned", time.time())
                    return "Selected version retained; automatic updates paused"
            except (OSError, ValueError, KeyError, TypeError):
                save("error", time.time())
                raise
        def observed(url, limit):
            nonlocal latest
            data = (download or updater.fetch)(url, limit)
            if url == updater.CHANNEL:
                manifest = json.loads(data)
                if manifest == {"schema": 1, "sequence": 0, "status": "awaiting-first-verified-release"}:
                    latest = 0
                else:
                    latest = updater.validate(manifest)["sequence"]
                    if latest > updater.highest(root):
                        save("available")
            return data
        try:
            result = updater.check_release(root, download=observed)
            after = active(root)
            state = "ready" if after != before else (
                "inactive" if latest == 0 else "current" if after == latest else
                "rollback" if latest is not None and after < latest else "error")
            save(state, time.time())
            return result
        except Exception:
            save("error", time.time())
            raise

def main():
    if os.geteuid() == 0:
        raise SystemExit("Run as beatbox-update, not root")
    spec = importlib.util.spec_from_file_location("beatbox_existing_updater", pathlib.Path(__file__).with_name("auto-update.py"))
    updater = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(updater)
    version_file = pathlib.Path(__file__).with_name("version-switch.py")
    versions = None
    if version_file.is_file():
        vs = importlib.util.spec_from_file_location("beatbox_versions", version_file)
        versions = importlib.util.module_from_spec(vs)
        vs.loader.exec_module(versions)
    print(run_check(updater, versions=versions))

if __name__ == "__main__":
    main()
