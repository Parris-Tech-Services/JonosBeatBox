#!/usr/bin/env python3
"""User-only offline BeatBox demo. Install from an inspected local checkout/USB."""
import argparse
import contextlib
import fcntl
import functools
import http.server
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import threading
import time
from urllib.parse import urlsplit, unquote

PORT = 8766
URL = f"http://127.0.0.1:{PORT}/?lite=1&automic=1"
PAGES = ("index.html", "beat-lab.html", "drum-tutor.html")
BASE = Path.home() / ".local/share/jonos-beatbox-demo"

class Handler(http.server.SimpleHTTPRequestHandler):
    def allowed(self):
        if self.headers.get_all("Host", []) != [f"127.0.0.1:{PORT}"]:
            return False
        p = unquote(urlsplit(self.path).path)
        if p == "/":
            p = "/index.html"
        if "\\" in p or ".." in p.split("/") or "\0" in p:
            return False
        root = Path(self.directory).resolve()
        target = (root / p.lstrip("/")).resolve()
        return target.is_file() and target.is_relative_to(root) and (
            p in ("/index.html", "/beat-lab.html", "/drum-tutor.html", "/wallpaper.png")
            or (p.startswith("/assets/production-art/") and target.is_relative_to(root / "assets/production-art"))
        )
    def do_GET(self):
        if self.allowed():
            super().do_GET()
        else:
            self.send_error(404)
    def do_HEAD(self):
        if self.allowed():
            super().do_HEAD()
        else:
            self.send_error(404)
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; frame-ancestors 'none'")
        super().end_headers()

def copy_site(src, dest):
    for name in PAGES:
        p = src / name
        if not p.is_file() or p.is_symlink():
            raise ValueError("Missing regular source page: " + name)
        if name == "index.html" and 'id="bb-shutdown"' in p.read_text():
            raise ValueError("Use clean repository pages, not an ASUS-specific shutdown patch")
    art = src / "assets/production-art"
    if not art.is_dir() or any(p.is_symlink() for p in [art, *art.rglob("*")]):
        raise ValueError("Expected local production art without symlinks")
    dest.mkdir()
    (dest / "assets").mkdir()
    for name in PAGES:
        shutil.copy2(src / name, dest / name)
    shutil.copytree(art, dest / "assets/production-art")
    for p in [src / "wallpaper.png", src / "assets/Jonos-BeatBox-Wallpaper.png"]:
        if p.is_file() and not p.is_symlink():
            shutil.copy2(p, dest / "wallpaper.png")
            break

PREFS = {
    "browser.startup.homepage": URL,
    "browser.startup.page": 1,
    "browser.shell.checkDefaultBrowser": False,
    "browser.aboutwelcome.enabled": False,
    "browser.display.background_color": "#070b19",
    "browser.startup.blankWindow": False,
    "browser.startup.preXulSkeletonUI": False,
    "media.autoplay.default": 0,
    "toolkit.legacyUserProfileCustomizations.stylesheets": True,
}

def profile_config(profile, site):
    import json
    profile.mkdir(mode=0o700, exist_ok=True)
    if profile.is_symlink() or any(os.path.lexists(profile / n) for n in ("parent.lock", ".parentlock", "lock")):
        raise ValueError("Close the dedicated demo Firefox profile first")
    p = profile / "user.js"
    if p.is_symlink():
        raise ValueError("Refusing symlink in demo profile")
    old = p.read_text() if p.exists() else ""
    lines = [line for line in old.splitlines() if not any(re.match(r'\s*user_pref\("' + re.escape(key) + r'"', line) for key in PREFS)]
    new = "\n".join(lines + [f"user_pref({json.dumps(k)}, {json.dumps(v)});" for k,v in PREFS.items()]) + "\n"
    if old != new:
        if p.exists():
            shutil.copy2(p, profile / ("user.js.backup-" + str(time.time_ns())))
        p.write_text(new)
    chrome = profile / "chrome"
    chrome.mkdir(exist_ok=True)
    if chrome.is_symlink():
        raise ValueError("Refusing symlink in demo chrome")
    if (site / "wallpaper.png").is_file():
        for path in (chrome / "wallpaper.png", chrome / "userContent.css"):
            if path.is_symlink():
                raise ValueError("Refusing symlink in demo wallpaper")
        shutil.copy2(site / "wallpaper.png", chrome / "wallpaper.png")
        (chrome / "userContent.css").write_text('@-moz-document url("about:blank"), url("about:home"), url("about:newtab") {html,body{background:#070b19 url("wallpaper.png") center center / cover no-repeat fixed !important;}}\n')

@contextlib.contextmanager
def lock(base):
    base.mkdir(parents=True, exist_ok=True, mode=0o700)
    if base.is_symlink():
        raise ValueError("Refusing symlink demo directory")
    with (base / "launch.lock").open("a") as f:
        fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield

def install(src, base, desktop=True):
    with lock(base):
        with tempfile.TemporaryDirectory(dir=base) as temp:
            new = Path(temp) / "site"
            copy_site(src, new)
            profile_config(base / "profile", new)
            old = base / "site"
            if old.exists():
                old.rename(base / ("site-backup-" + str(time.time_ns())))
            new.rename(old)
        launcher = base / "portable-beatbox-demo.py"
        if launcher.resolve() != Path(__file__).resolve():
            shutil.copy2(__file__, launcher)
        if desktop:
            # User-owned entries only. No autostart or system policy.
            exe = str(launcher).replace("\\", "\\\\").replace('"', '\\"').replace("%", "%%")
            icon = base / "site/wallpaper.png"
            entry = '[Desktop Entry]\nType=Application\nName=Jono’s BeatBox Demo\nExec=python3 "' + exe + '" run\nIcon=' + (str(icon) if icon.is_file() else "applications-multimedia") + '\nTerminal=false\nCategories=AudioVideo;Game;\n'
            for folder, name in [(Path.home() / "Desktop", "Jonos BeatBox Demo.desktop"), (Path.home() / ".local/share/applications", "jonos-beatbox-demo.desktop")]:
                folder.mkdir(parents=True, exist_ok=True)
                p = folder / name
                p.write_text(entry)
                p.chmod(0o755)

def run(base, kiosk=False):
    with lock(base):
        site = base / "site"
        if not all((site / p).is_file() for p in PAGES):
            raise ValueError("Install demo first")
        firefox = shutil.which("firefox")
        if not firefox:
            raise ValueError("Install Firefox through the distribution first")
        with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(Handler, directory=str(site))) as server:
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                return subprocess.call([firefox, "--no-remote", "--profile", str(base / "profile"), "--kiosk" if kiosk else "--new-window", URL])
            finally:
                server.shutdown()
                worker.join()

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("action", choices=("install", "run"))
    p.add_argument("--source", type=Path, default=Path(__file__).resolve().parents[1])
    p.add_argument("--kiosk", action="store_true")
    args = p.parse_args()
    if os.geteuid() == 0:
        p.error("Run as the normal desktop user; sudo is not needed")
    if args.action == "install":
        install(args.source.resolve(), BASE)
        print("Offline demo installed. Launch from the desktop shortcut. Allow the microphone only for the demo origin when prompted.")
    else:
        raise SystemExit(run(BASE, args.kiosk))

if __name__ == "__main__":
    main()
