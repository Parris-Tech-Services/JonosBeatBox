#!/usr/bin/env python3
"""Retained-release selection, using only the existing unprivileged updater."""
import fcntl
import json
import os
import re
import stat
import time
from pathlib import Path

POLICY = "version-policy.json"
REQUEST = Path("/var/lib/jonos-beatbox-update/version-request")
ORIGIN = "http://127.0.0.1:8765"
ACTION = re.compile(r"(?:select:[1-9][0-9]{0,15}|resume):[0-9a-f]{24}")

def policy(root):
    try:
        p = json.loads((root / POLICY).read_text())
        n = p.get("pinned")
        if n is None:
            return None
        if type(n) is not int or not 0 < n <= 2**53-1:
            raise ValueError("Invalid pinned sequence")
        return n
    except FileNotFoundError:
        return None
    except (OSError, ValueError, TypeError, AttributeError) as e:
        raise ValueError("Invalid version policy; automatic update paused") from e

def retained(updater, root):
    """Only previously installed, fully verified stable assets are selectable."""
    found = {}
    releases = (root / "releases").resolve()
    floor = updater.highest(root)
    for dest in sorted(releases.iterdir()):
        if dest.is_symlink() or not dest.is_dir() or not re.fullmatch(r"[1-9][0-9]{0,15}-[0-9a-f]{40}", dest.name):
            continue
        try:
            mf = dest / "release.json"
            if mf.is_symlink() or not mf.is_file() or mf.stat().st_size > 65536:
                continue
            manifest = updater.validate(json.loads(mf.read_text()))
            seq = manifest["sequence"]
            if seq > floor or dest.name != f'{seq}-{manifest["commit"]}':
                continue
            for name, meta in manifest["files"].items():
                f = dest / name
                if f.is_symlink() or not f.is_file() or f.stat().st_size != meta["size"]:
                    raise ValueError("Unsafe asset")
                updater.verify(f.read_bytes(), meta)
            if seq in found:
                # A sequence must identify exactly one commit.
                found[seq] = None
            else:
                page = (dest / "index.html").read_text()
                m = re.search(r'const APP_VERSION\s*=\s*["\']([0-9]+\.[0-9]+\.[0-9]+)["\']', page)
                found[seq] = (dest, manifest, m.group(1) if m else None)
        except (OSError, ValueError, KeyError, TypeError):
            continue
    return {n: v for n, v in found.items() if v is not None}

def catalog(updater, root):
    _, active = updater.current(root)
    return {"installed": active["sequence"], "pinned": policy(root),
            "releases": [{"sequence": n, "version": item[2]} for n, item in sorted(retained(updater, root).items(), reverse=True)]}

def select_locked(updater, root, action):
    """Caller holds existing updater lock. Never lower the anti-downgrade floor."""
    versions = retained(updater, root)
    _, current = updater.current(root)
    if action == "resume":
        # Explicit user confirmation permits returning to the newest retained stable
        # build, including a previously rolled-back build. Never download arbitrary code.
        seq = max(versions, default=current["sequence"])
        pin = None
    elif re.fullmatch(r"select:[1-9][0-9]{0,15}", action):
        seq = int(action.split(":")[1])
        if seq not in versions:
            raise ValueError("Release unavailable or failed integrity validation")
        pin = seq
    else:
        raise ValueError("Invalid version action")
    if seq != current["sequence"]:
        if seq not in versions:
            raise ValueError("No verified target")
        updater.atomic_text(root / "highest", str(updater.highest(root)) + "\n")
        updater.activate(root, versions[seq][0])
    updater.atomic_text(root / POLICY, json.dumps({"pinned": pin}) + "\n")
    return catalog(updater, root)

def switch(updater, root, action):
    with (root / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        return select_locked(updater, root, action)

def queue(path, action):
    if not isinstance(action, str) or not ACTION.fullmatch(action):
        raise ValueError("Invalid version request")
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        st = os.fstat(fd)
        if not stat.S_ISREG(st.st_mode) or st.st_nlink != 1:
            raise ValueError("Invalid marker")
        if time.time() - st.st_mtime < 30:
            return False
        out = os.open(path, os.O_WRONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
        try:
            other = os.fstat(out)
            if (other.st_dev, other.st_ino) != (st.st_dev, st.st_ino):
                raise ValueError("Marker changed")
            os.write(out, action.encode("ascii"))
            os.ftruncate(out, len(action))
        finally:
            os.close(out)
        return True
    finally:
        os.close(fd)

def consume_locked(updater, root, request=REQUEST):
    """Existing service owns the lock. A consumed request cannot replay on timer ticks."""
    try:
        with request.open("rb") as f:
            raw = f.read(128).decode("ascii")
        if not ACTION.fullmatch(raw):
            return None
        action, nonce = raw.rsplit(":", 1)
        marker = root / "last-version-request"
        if marker.exists() and marker.read_text().strip() == nonce:
            return None
        # Mark before applying: failure must not repeat a switch automatically.
        updater.atomic_text(marker, nonce + "\n")
        try:
            result = select_locked(updater, root, action)
            updater.atomic_text(root / "version-result.json", json.dumps({"nonce": nonce, "state": "done"}) + "\n")
            return result
        except (OSError, ValueError, KeyError, TypeError):
            updater.atomic_text(root / "version-result.json", json.dumps({"nonce": nonce, "state": "error"}) + "\n")
            return None
    except (OSError, ValueError, UnicodeError):
        return None

def check_allowed(host, origin, action, length):
    return host == "127.0.0.1:8765" and origin == ORIGIN and length in (None, "0") and isinstance(action, str) and ACTION.fullmatch(action) is not None

def result(root):
    try:
        r = json.loads((root / "version-result.json").read_text())
        if re.fullmatch(r"[0-9a-f]{24}", r.get("nonce", "")) and r.get("state") in ("done", "error"):
            return r
    except (OSError, ValueError, TypeError, AttributeError):
        pass
    return None

class VersionRoutes:
    """Compose before UpdateRoutes; inject existing updater and managed root."""
    version_updater = None
    version_root = Path("/opt/jonos-beatbox/managed")
    version_request = REQUEST
    def do_GET(self):
        if self.path != "/update-versions.json":
            return super().do_GET()
        if self.headers.get("Host") != "127.0.0.1:8765":
            return self.send_error(403)
        try:
            self.update_json({**catalog(self.version_updater, self.version_root), "result": result(self.version_root)})
        except (OSError, ValueError, KeyError, TypeError):
            self.update_json({"releases": [], "installed": None, "pinned": None, "result": None}, 503)
    def do_POST(self):
        if self.path != "/update-version":
            return super().do_POST()
        value = self.headers.get("X-BeatBox-Version")
        if self.headers.get("Transfer-Encoding") or not check_allowed(self.headers.get("Host"), self.headers.get("Origin"), value, self.headers.get("Content-Length")):
            return self.send_error(403)
        try:
            accepted = queue(self.version_request, value)
        except (OSError, ValueError):
            return self.update_json({"state": "unavailable"}, 503)
        return self.update_json({"state": "queued" if accepted else "cooldown"}, 202 if accepted else 429)
