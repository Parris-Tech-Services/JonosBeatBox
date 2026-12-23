#!/usr/bin/env python3
"""User-only offline BeatBox demo. Install from an inspected local checkout/USB."""
import argparse
import contextlib
import fcntl
import functools
import http.server
import hashlib
import importlib.util
import json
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

def load_helper(name):
    here = Path(__file__).resolve().parent
    spec = importlib.util.spec_from_file_location(name, here / (name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

class Updates:
    """Unprivileged, fixed-channel update service. Never download executables."""
    def __init__(self, base, download=None):
        self.root = base / "managed"
        self.root.mkdir(exist_ok=True, mode=0o700)
        self.up = load_helper("auto-update")
        self.versions = load_helper("version-switch")
        self.download = download or self.up.fetch
        self.mutex = threading.RLock()
        self.busy = False
        self.checked = 0
        self.latest = None
        self.result = None
        self.state = "unknown"
        releases = self.root / "releases"
        releases.mkdir(exist_ok=True)
        if not (self.root / "current").is_symlink():
            initial = releases / "baseline"
            initial.mkdir(exist_ok=True)
            files = {}
            for n in PAGES:
                data = (base / "site" / n).read_bytes()
                meta = {"size":len(data),"sha256":hashlib.sha256(data).hexdigest()}
                self.up.verify(data, meta)
                (initial / n).write_bytes(data)
                files[n] = meta
            self.up.atomic_text(initial / "release.json",json.dumps({"sequence":0,"files":files}))
            self.up.activate(self.root,initial)
        self.up.current(self.root)

    def status(self):
        with self.mutex:
            _, m = self.up.current(self.root)
            return {"state":self.state,"installed":m["sequence"],"latest":self.latest,"checked_at":self.checked}

    def catalog(self):
        with self.mutex:
            return {**self.versions.catalog(self.up,self.root),"result":self.result}

    def page(self,name):
        with self.mutex:
            dest,m=self.up.current(self.root)
            data=(dest/name).read_bytes()
            self.up.verify(data,m["files"][name])
            return data

    def check(self):
        with self.mutex:
            if self.busy:
                return False
            self.busy=True
            self.state="checking"
        threading.Thread(target=self.perform_check,daemon=True).start()
        return True

    def perform_check(self):
        try:
            if self.versions.policy(self.root) is not None:
                with self.mutex:
                    self.state="pinned"
                return
            before=self.up.current(self.root)[1]["sequence"]
            def observed(url,limit):
                data=self.download(url,limit)
                if url==self.up.CHANNEL:
                    m=self.up.validate(json.loads(data))
                    with self.mutex:
                        self.latest=m["sequence"]
                        if self.latest>before:self.state="available"
                return data
            with (self.root/"lock").open("a") as f:
                fcntl.flock(f,fcntl.LOCK_EX)
                self.up.check_release(self.root,download=observed)
            after=self.up.current(self.root)[1]["sequence"]
            with self.mutex:
                self.state="ready" if before!=after else "current" if after==self.latest else "rollback"
                self.checked=time.time()
        except Exception:
            with self.mutex:
                self.state="error"
        finally:
            with self.mutex:
                self.busy=False

    def switch(self,value):
        if not self.versions.ACTION.fullmatch(value):
            return False
        action,nonce=value.rsplit(":",1)
        with self.mutex:
            if self.busy:return False
            self.busy=True
        try:
            with self.mutex:
                self.versions.switch(self.up,self.root,action)
                self.result={"nonce":nonce,"state":"done"}
                self.state="pinned" if self.versions.policy(self.root) else "ready"
        except (OSError,ValueError,KeyError,TypeError):
            with self.mutex:
                self.result={"nonce":nonce,"state":"error"}
        finally:
            with self.mutex:self.busy=False
        return True

class Handler(http.server.SimpleHTTPRequestHandler):
    updates = None
    def local(self):
        return self.headers.get_all("Host",[]) == [f"127.0.0.1:{PORT}"]
    def reply(self,payload,code=200):
        data=json.dumps(payload,allow_nan=False).encode()
        self.send_response(code)
        self.send_header("Content-Type","application/json")
        self.send_header("Content-Length",str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def serve_page(self,head=False):
        p=urlsplit(self.path).path
        n="index.html" if p=="/" else p.lstrip("/")
        if not self.updates or n not in PAGES or not self.local():return False
        try:data=self.updates.page(n)
        except (OSError,ValueError,KeyError):
            self.send_error(503)
            return True
        self.send_response(200)
        self.send_header("Content-Type","text/html; charset=utf-8")
        self.send_header("Content-Length",str(len(data)))
        self.end_headers()
        if not head:self.wfile.write(data)
        return True
    def do_POST(self):
        if not self.updates:
            self.send_error(501)
            return
        if (not self.local() or self.headers.get_all("Origin",[]) != [f"http://127.0.0.1:{PORT}"]
            or self.headers.get_all("Content-Length",[]) not in ([],["0"])
            or self.headers.get_all("Transfer-Encoding") or self.headers.get_all("Expect")):
            self.send_error(403)
            return
        if self.path=="/update-check" and self.headers.get_all("X-BeatBox-Update",[])==["1"]:
            self.updates.check()
            self.reply({"state":"queued"},202)
        elif self.path=="/update-version":
            v=self.headers.get_all("X-BeatBox-Version",[])
            if len(v)==1 and self.updates.switch(v[0]):self.reply({"state":"queued"},202)
            else:self.send_error(409)
        else:self.send_error(403)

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
        if self.updates and self.local():
            if self.path=="/update-status.json":
                self.reply(self.updates.status())
                return
            if self.path=="/update-versions.json":
                self.reply(self.updates.catalog())
                return
        if self.serve_page():return
        if self.allowed():
            super().do_GET()
        else:
            self.send_error(404)
    def do_HEAD(self):
        if self.serve_page(True):return
        if self.allowed():
            super().do_HEAD()
        else:
            self.send_error(404)
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'")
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
        for name in ("auto-update.py","version-switch.py"):
            helper=Path(__file__).resolve().with_name(name)
            dest=base/name
            if helper.resolve()!=dest.resolve():
                shutil.copy2(helper,dest)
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
        service=Updates(base)
        class LocalHandler(Handler):
            updates=service
        with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(LocalHandler, directory=str(site))) as server:
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                return subprocess.call([firefox, "--no-remote", "--profile", str(base / "profile"), "--kiosk" if kiosk else "--new-window", URL])
            finally:
                server.shutdown()
                worker.join()

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("action", choices=("install", "run", "check"))
    p.add_argument("--source", type=Path, default=Path(__file__).resolve().parents[1])
    p.add_argument("--kiosk", action="store_true")
    args = p.parse_args()
    if os.geteuid() == 0:
        p.error("Run as the normal desktop user; sudo is not needed")
    if args.action == "install":
        install(args.source.resolve(), BASE)
        print("Offline demo installed. Launch from the desktop shortcut. Allow the microphone only for the demo origin when prompted.")
    elif args.action == "check":
        with lock(BASE):
            service=Updates(BASE)
            service.busy=True
            service.perform_check()
            print(json.dumps(service.status(),indent=2))
            if service.status()["state"]=="error":raise SystemExit(1)
    else:
        raise SystemExit(run(BASE, args.kiosk))

if __name__ == "__main__":
    main()
