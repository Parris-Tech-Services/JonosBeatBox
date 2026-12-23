#!/usr/bin/env python3
"""Stage legacy ASUS commissioning improvements for review; NEVER install or run as root.

The output is a separate maintenance candidate, not a BeatBox stable update.
Do not replace a launcher that has the secure update/external-app broker.
"""
import argparse
import configparser
import hashlib
import json
import os
from pathlib import Path
import shutil

SERVER = '''#!/usr/bin/env python3
import functools
import hmac
import http.server
from pathlib import Path
import secrets
import subprocess
from urllib.parse import urlsplit, unquote

ROOT = Path("/opt/jonos-beatbox")
PORT = 8765
HOST = "127.0.0.1:8765"
ORIGIN = "http://" + HOST
TOKEN = secrets.token_urlsafe(32)
BUTTON = """
<button id="bb-shutdown" style="position:fixed;bottom:12px;right:12px;z-index:9999;background:#351e2b;color:white;border:1px solid #a85a68;border-radius:10px;padding:12px 18px;font-size:14px">&#9211; Shut down computer</button>
<script>
document.getElementById("bb-shutdown").onclick=async function(){
  if(!confirm("Finished playing? Shut down the computer?"))return;
  this.disabled=true;
  try{
    const r=await fetch("/shutdown",{method:"POST",headers:{"X-BeatBox-Action": "__TOKEN__"}});
    if(!r.ok){alert("Shutdown unavailable. Use normal system shutdown.");this.disabled=false}
  }catch(e){this.disabled=false;alert("Shutdown request interrupted. Check the computer.")}
};
</script>
"""

def authorised(peer, headers, token):
    def one(name):
        items = headers.get_all(name, [])
        return items[0] if len(items) == 1 else None
    value = one("X-BeatBox-Action")
    return (peer == "127.0.0.1" and one("Host") == HOST
            and one("Origin") == ORIGIN and isinstance(value, str)
            and value.isascii() and hmac.compare_digest(value, token)
            and headers.get_all("Content-Length", []) in ([], ["0"])
            and not headers.get_all("Transfer-Encoding") and not headers.get_all("Expect"))

def poweroff():
    # No privilege grant. Respect existing local logind policy. Never use sudo.
    prefix = ["/usr/bin/busctl", "call", "org.freedesktop.login1",
              "/org/freedesktop/login1", "org.freedesktop.login1.Manager"]
    can = subprocess.run(prefix + ["CanPowerOff"], capture_output=True, text=True, timeout=5)
    if can.returncode or can.stdout.strip() != 's "yes"':
        return False
    result = subprocess.run(prefix + ["PowerOff", "b", "false"], capture_output=True, timeout=5)
    return result.returncode == 0

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'")
        super().end_headers()
    def page(self, head=False):
        if self.headers.get_all("Host", []) != [HOST]:
            self.send_error(403)
            return
        p = unquote(urlsplit(self.path).path)
        if chr(0) in p:
            self.send_error(400)
            return
        root = Path(self.directory).resolve()
        target = (root / p.lstrip("/")).resolve()
        if p in ("/", "/index.html"):
            page = (root / "index.html").read_text()
            if 'id="bb-shutdown"' in page:
                self.send_error(409, "Review legacy shutdown markup before applying maintenance")
                return
            before, end, after = page.rpartition("</body>")
            if not end:
                self.send_error(500)
                return
            data = (before + BUTTON.replace("__TOKEN__",TOKEN) + end + after).encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            if not head:
                self.wfile.write(data)
            return
        if (".." in p.split("/") or chr(92) in p or not target.is_file()
            or not target.is_relative_to(root) or not (p in ("/beat-lab.html","/drum-tutor.html")
            or (p.startswith("/assets/production-art/") and target.is_relative_to(root / "assets/production-art")))):
            self.send_error(404)
            return
        if head:
            super().do_HEAD()
        else:
            super().do_GET()
    def do_GET(self):
        self.page()
    def do_HEAD(self):
        self.page(True)
    def do_POST(self):
        self.close_connection = True
        if self.path != "/shutdown" or not authorised(self.client_address[0], self.headers, TOKEN):
            self.send_error(403)
            return
        try:
            ok = poweroff()
        except (OSError, subprocess.SubprocessError):
            ok = False
        self.send_response(200 if ok else 503)
        self.send_header("Content-Length", "0")
        self.end_headers()

if __name__ == "__main__":
    with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(Handler, directory=str(ROOT))) as server:
        server.serve_forever()
'''

SESSION = '''#!/bin/bash
set -u
R=/opt/jonos-beatbox
mkdir -p "$HOME/.local/state/jonos-beatbox"
exec >>"$HOME/.local/state/jonos-beatbox/startup.log" 2>&1
exec 9>"$HOME/.local/state/jonos-beatbox/startup.lock"
flock -n 9 || exit 0
"$R/splash.py" &
SPLASH=$!
trap 'kill "$SPLASH" 2>/dev/null || true' EXIT
(
 for i in $(seq 1 15); do
  while IFS= read -r key; do
   xfconf-query -c xfce4-desktop -p "$key" -s "$R/wallpaper.png" || true
   xfconf-query -c xfce4-desktop -p "${key%/last-image}/image-style" -n -t int -s 5 || true
   xfconf-query -c xfce4-desktop -p "${key%/last-image}/backdrop-cycle-enable" -n -t bool -s false || true
  done < <(xfconf-query -c xfce4-desktop -l | grep '/last-image$')
  for p in $(xfconf-query -c xfce4-panel -l | sed -n 's|^\\(/panels/panel-[0-9]*\\)/.*|\\1|p' | sort -u); do
   xfconf-query -c xfce4-panel -p "$p/autohide-behavior" -n -t uint -s 2 || true
  done
  sleep 2
 done
) &
for i in $(seq 1 30); do
 curl -fsS http://127.0.0.1:8765/ -o /dev/null && break
 sleep 1
done
curl -fsS http://127.0.0.1:8765/ -o /dev/null || exit 1
firefox --no-remote --profile "$HOME/.local/share/jonos-beatbox/firefox" --kiosk "http://127.0.0.1:8765/?lite=1&automic=1" &
APP=$!
for i in $(seq 1 90); do
 if wmctrl -l | grep -q "Jono's BeatBox"; then sleep 1; break; fi
 kill -0 "$APP" 2>/dev/null || break
 sleep 1
done
kill "$SPLASH" 2>/dev/null || true
wait "$APP"
'''

SERVICE = '''[Unit]
Description=Jono's BeatBox local offline server
After=local-fs.target
[Service]
Type=simple
User=jono
WorkingDirectory=/opt/jonos-beatbox
ExecStart=/usr/bin/python3 /opt/jonos-beatbox/serve.py
Restart=on-failure
RestartSec=2
NoNewPrivileges=true
[Install]
WantedBy=multi-user.target
'''

def stage(source, output):
    if output.exists():
        raise ValueError("Choose a new output directory")
    wall = source / "assets/Jonos-BeatBox-Wallpaper.png"
    theme = source / "plymouth/jonos-beatbox"
    if not wall.is_file() or not (theme / "jonos-beatbox.plymouth").is_file():
        raise ValueError("Original repository artwork and theme required")
    splash = (source / "splash.py").read_text()
    if "W, H = 1600, 900" not in splash:
        raise ValueError("Splash source changed; review dynamic sizing")
    splash = splash.replace("W, H = 1600, 900", "screen = Gdk.Screen.get_default()\\nW, H = screen.get_width(), screen.get_height()".replace("\\n", "\n"))
    splash = splash.replace("box.set_margin_start(190)", "box.set_margin_start(max(32, int(W*.12)))")
    splash = splash.replace("box.set_margin_end(190)", "box.set_margin_end(max(32, int(W*.12)))")
    splash = splash.replace("self.bar.set_size_request(1220, 16)", "self.bar.set_size_request(max(100,int(W*.76)), 16)")
    compile(splash, "splash.py", "exec")
    compile(SERVER, "serve.py", "exec")
    cfg = configparser.ConfigParser(interpolation=None)
    cfg.optionxform = str
    cfg.read(theme / "jonos-beatbox.plymouth")
    if cfg["Plymouth Theme"]["ModuleName"] != "two-step":
        raise ValueError("Unexpected Plymouth module")
    cfg["two-step"]["ScaleBackgroundImage"] = "true"
    cfg["boot-up"]["UseProgressBar"] = "true"
    cfg["boot-up"]["UseFirmwareBackground"] = "false"
    output.mkdir(parents=True)
    shutil.copytree(theme, output / "plymouth/jonos-beatbox")
    shutil.copy2(wall, output / "wallpaper.png")
    shutil.copy2(wall, output / "plymouth/jonos-beatbox/background.png")
    with (output / "plymouth/jonos-beatbox/jonos-beatbox.plymouth").open("w") as f:
        cfg.write(f, space_around_delimiters=False)
    files = {
        "splash.py": splash,
        "desktop-session.sh": SESSION,
        "serve.py": SERVER,
        "jonos-beatbox-web.service": SERVICE,
        "xfce4-panel.desktop": "[Desktop Entry]\nType=Application\nName=XFCE Panel\nHidden=true\n",
        "firefox-user.js.fragment": 'user_pref("browser.startup.homepage","http://127.0.0.1:8765/?lite=1&automic=1");\nuser_pref("browser.startup.page",1);\nuser_pref("toolkit.legacyUserProfileCustomizations.stylesheets",true);\n',
        "userContent.css": '@-moz-document url("about:blank"),url("about:home"),url("about:newtab"){html,body{background:#070b19 url("beatbox-wallpaper.png") center center / cover no-repeat fixed !important;}}\n',
        "userChrome.css": '#main-window,#browser,#appcontent,#tabbrowser-tabpanels,.browserContainer{background:#070b19 url("beatbox-wallpaper.png") center center / cover no-repeat !important;}\n',
        "lightdm.conf.fragment": "[Seat:*]\nautologin-user=jono\nautologin-user-timeout=0\nautologin-guest=false\n",
        "grub.cfg.fragment": 'GRUB_TIMEOUT_STYLE=hidden\nGRUB_TIMEOUT=0\nGRUB_DEFAULT=0\nGRUB_DISABLE_OS_PROBER=false\nGRUB_BACKGROUND=/opt/jonos-beatbox/wallpaper.png\n',
        "99_zz_jonos_beatbox_timeout": '#!/bin/sh\ncat <<\\EOF\nif [ "${recordfail}" != 1 ]; then\n  set timeout_style=hidden\n  set timeout=0\nfi\nEOF\n',
        "REVIEW.txt": "Staging only. See docs/ASUS-THINKPAD-HANDOFF.md. Do not apply to a newer secure launcher or directly via the app updater. No partition changes, privilege grants, automatic service installation or shutdown performed.\n"
    }
    for name, content in files.items():
        p = output / name
        p.write_text(content)
        if name.endswith((".py", ".sh")) or name.startswith("99_zz"):
            p.chmod(0o755)
    hashes = {str(p.relative_to(output)): hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(output.rglob("*")) if p.is_file()}
    (output / "SHA256.json").write_text(json.dumps(hashes, indent=2) + "\n")
    return hashes

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--source", type=Path, default=Path(__file__).resolve().parents[1])
    p.add_argument("--output", type=Path, required=True)
    a = p.parse_args()
    if os.geteuid() == 0:
        p.error("Stage as the normal user, not root")
    hashes = stage(a.source.resolve(), a.output)
    print(f"Staged {len(hashes)} reviewed-candidate files. No system files touched.")
if __name__ == "__main__":
    main()
