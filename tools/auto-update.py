#!/usr/bin/env python3
"""Pull verified app-only releases. Run as a restricted service user, never root."""
import argparse
import fcntl
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
import urllib.request
from pathlib import Path

BASE = "https://raw.githubusercontent.com/Parris-Tech-Services/JonosBeatBox/"
CHANNEL = BASE + "main/updates/stable.json"
ASSETS = ("index.html", "drum-tutor.html", "beat-lab.html")
LIMIT = 2 * 1024 * 1024
DEFAULT_ROOT = Path("/opt/jonos-beatbox/managed")

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def fetch(url, limit):
    if not url.startswith(BASE):
        raise ValueError("Untrusted download URL")
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    with opener.open(urllib.request.Request(url, headers={"User-Agent": "BeatBox-Updater/1", "Cache-Control": "no-cache"}), timeout=30) as response:
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError("Download exceeds size limit")
    return data

def validate(m):
    if not isinstance(m, dict) or m.get("schema") != 1:
        raise ValueError("Unknown manifest schema")
    seq = m.get("sequence")
    if type(seq) is not int or not 1 <= seq <= 2**53-1:
        raise ValueError("Invalid sequence")
    if not isinstance(m.get("commit"), str) or not re.fullmatch(r"[0-9a-f]{40}", m["commit"]):
        raise ValueError("Invalid commit")
    if not isinstance(m.get("evidence"), str) or not m["evidence"].strip():
        raise ValueError("No release evidence")
    files = m.get("files")
    if not isinstance(files, dict) or set(files) != set(ASSETS):
        raise ValueError("Unexpected release assets")
    for name, meta in files.items():
        if not isinstance(meta, dict) or type(meta.get("size")) is not int or not 0 < meta["size"] <= LIMIT:
            raise ValueError("Invalid size: " + name)
        if not isinstance(meta.get("sha256"), str) or not re.fullmatch(r"[0-9a-f]{64}", meta["sha256"]):
            raise ValueError("Invalid SHA256: " + name)
    return m

def verify(data, meta):
    if len(data) != meta["size"] or hashlib.sha256(data).hexdigest() != meta["sha256"]:
        raise ValueError("Release asset integrity failure")
    if not data.lstrip().lower().startswith(b"<!doctype html>"):
        raise ValueError("Invalid app HTML")

def atomic_text(path, text):
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as f:
        tmp = Path(f.name)
        f.write(text)
        f.flush()
        os.fsync(f.fileno())
    try:
        tmp.chmod(0o644)
        os.replace(tmp, path)
    finally:
        tmp.unlink(missing_ok=True)

def sync_dir(path):
    fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)

def current(root):
    link = root / "current"
    if not link.is_symlink():
        raise ValueError("Updater not initialised")
    dest = link.resolve(strict=True)
    if dest.parent != (root / "releases").resolve():
        raise ValueError("Invalid current release path")
    meta = json.loads((dest / "release.json").read_text())
    if type(meta.get("sequence")) is not int or meta["sequence"] < 0:
        raise ValueError("Invalid local release metadata")
    return dest, meta

def highest(root):
    _, meta = current(root)
    path = root / "highest"
    return max(meta["sequence"], int(path.read_text()) if path.exists() else 0)

def activate(root, dest):
    if dest.resolve().parent != (root / "releases").resolve():
        raise ValueError("Invalid release path")
    tmp = root / ".current-next"
    tmp.unlink(missing_ok=True)
    tmp.symlink_to(Path("releases") / dest.name)
    os.replace(tmp, root / "current")
    sync_dir(root)

def check_release(root, download=fetch):
    seen = highest(root)
    raw = json.loads(download(CHANNEL, 65536))
    if raw == {"schema": 1, "sequence": 0, "status": "awaiting-first-verified-release"}:
        return "No stable release published yet"
    m = validate(raw)
    if m["sequence"] <= seen:
        return "No new stable release"
    releases = root / "releases"
    name = f'{m["sequence"]}-{m["commit"]}'
    dest = releases / name
    if dest.exists():
        # Interrupted prior activation: verify every byte before reuse.
        if json.loads((dest / "release.json").read_text()) != m:
            raise ValueError("Existing release metadata mismatch")
        for file, meta in m["files"].items():
            verify((dest / file).read_bytes(), meta)
    else:
        stage = Path(tempfile.mkdtemp(prefix=".staging-", dir=releases))
        try:
            for file, meta in m["files"].items():
                data = download(BASE + m["commit"] + "/" + file, meta["size"])
                verify(data, meta)
                with (stage / file).open("xb") as f:
                    f.write(data)
                    f.flush()
                    os.fsync(f.fileno())
                (stage / file).chmod(0o644)
            atomic_text(stage / "release.json", json.dumps(m, indent=2) + "\n")
            stage.chmod(0o755)
            sync_dir(stage)
            stage.rename(dest)
            sync_dir(releases)
        finally:
            if stage.exists():
                shutil.rmtree(stage)
    # Record the new release and atomically switch both pages together.
    activate(root, dest)
    atomic_text(root / "highest", str(m["sequence"]) + "\n")
    sync_dir(root)
    return f'Activated stable sequence {m["sequence"]} ({m["commit"]})'

def rollback(root):
    _, active = current(root)
    candidates = []
    for p in (root / "releases").iterdir():
        if p.is_symlink() or not p.is_dir() or p.name.startswith("."):
            continue
        try:
            meta = json.loads((p / "release.json").read_text())
            seq = meta["sequence"]
            if type(seq) is not int or not 0 <= seq < active["sequence"]:
                continue
            if seq == 0:
                # Initial locally installed baseline, with recorded checksums.
                if "index.html" not in meta["files"]:
                    continue
                if not set(meta["files"]).issubset(ASSETS):
                    continue
            else:
                validate(meta)
            for name, fmeta in meta["files"].items():
                verify((p / name).read_bytes(), fmeta)
            candidates.append((seq, p))
        except (OSError, ValueError, KeyError, TypeError):
            continue
    if not candidates:
        raise ValueError("No verified previous version available")
    seq, dest = max(candidates, key=lambda item: item[0])
    atomic_text(root / "highest", str(highest(root)) + "\n")
    sync_dir(root)
    activate(root, dest)
    return f"Rolled back to sequence {seq}; rejected sequence will not auto-reinstall"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    parser.add_argument("action", choices=("check", "status", "rollback"), default="check", nargs="?")
    args = parser.parse_args()
    if os.geteuid() == 0:
        parser.error("Run as beatbox-update, not root")
    root = args.root.resolve(strict=True)
    try:
        with (root / "lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            if args.action == "check":
                print(check_release(root))
            elif args.action == "rollback":
                print(rollback(root))
            else:
                _, meta = current(root)
                print(json.dumps({"active": meta, "highest_sequence": highest(root)}, indent=2))
    except (OSError, ValueError, KeyError, TypeError) as exc:
        print(f"Update not applied: {exc}", file=sys.stderr)
        return 1
    return 0

if __name__ == "__main__":
    sys.exit(main())
