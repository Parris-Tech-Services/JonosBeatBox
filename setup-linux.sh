#!/usr/bin/env bash
# Install the offline BeatBox on Linux Mint Xfce. Run from the administrator account.
set -euo pipefail
ROOT=/opt/jonos-beatbox
TARGET=jono
AUTO=0
DRY=0
WALLPAPER=""
SOURCE_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
usage() { echo "Usage: bash setup-linux.sh [--autologin] [--dry-run] [--source DIRECTORY] [--wallpaper PNG_OR_JPEG]"; }
while (($#)); do
  case "$1" in
    --autologin) AUTO=1; shift ;;
    --dry-run) DRY=1; shift ;;
    --wallpaper) [[ $# -ge 2 && -n "$2" && "$2" != --* ]] || { usage >&2; exit 2; }; WALLPAPER="$(realpath -- "$2")"; shift 2 ;;
    --source) [[ $# -ge 2 && -n "$2" && "$2" != --* ]] || { usage >&2; exit 2; }; SOURCE_DIR="$(realpath -- "$2")"; shift 2 ;;
    --help|-h) usage; exit 0 ;;
    *) usage >&2; exit 2 ;;
  esac
done
[[ -r "$SOURCE_DIR/preflight-linux.sh" ]] || { echo "Download the complete repository first (preflight-linux.sh missing)."; exit 1; }
bash "$SOURCE_DIR/preflight-linux.sh" "$AUTO" "$SOURCE_DIR"
if [[ -n "$WALLPAPER" ]]; then
  [[ -r "$WALLPAPER" ]] || { echo "Wallpaper is not readable"; exit 1; }
  case "${WALLPAPER,,}" in *.png|*.jpg|*.jpeg) ;; *) echo "Wallpaper must be PNG or JPEG"; exit 1;; esac
fi
if ((DRY)); then
  echo "=== Jono's BeatBox installation preview ==="
  echo "Account: create or reuse standard user jono; keep current administrator."
  echo "Application: /opt/jonos-beatbox (offline visualiser, launcher and artwork)."
  echo "Optional apps: install fixed-ID authenticated broker and wrappers; no third-party apps enabled."
  echo "Desktop: Jono-only dark theme, wallpaper, fullscreen startup and shortcut."
  if [[ -n "$WALLPAPER" ]]; then
    echo "Wallpaper: use supplied local PNG/JPEG."
  else
    echo "Wallpaper: use existing custom artwork if installed, otherwise bundled SVG."
  fi
  echo "Hostname: jonos-beatbox; preserve original hostname and hosts backup."
  if ((AUTO)); then
    echo "Login: configure LightDM autologin for jono."
  else
    echo "Login: do not change existing autologin configuration."
  fi
  if command -v firefox >/dev/null; then
    echo "Packages: Firefox available; no package installation planned."
  else
    echo "Packages: install Firefox via APT (internet required)."
  fi
  echo "Safety: no partition, bootloader, disk formatting or security-service changes."
  echo "DRY RUN COMPLETE: no sudo, accounts, packages or system settings changed."
  exit 0
fi
if [[ -e "$ROOT/managed" || -L "$ROOT/managed" ]]; then
  echo "Managed release installation detected. Do not rerun setup over it; use reviewed separate launcher maintenance." >&2
  exit 1
fi
for helper in external-app-session.py external-app-broker.py; do
  [[ -f "$SOURCE_DIR/tools/$helper" && ! -L "$SOURCE_DIR/tools/$helper" ]] || { echo "Missing reviewed external app helper: $helper" >&2; exit 1; }
done
sudo -v
if id "$TARGET" >/dev/null 2>&1; then
  if id -nG "$TARGET" | tr ' ' '\n' | grep -Eq '^(sudo|adm|root)$'; then
    echo "Existing jono account has administrative privileges; refusing to modify it." >&2; exit 1
  fi
  [[ "$(getent passwd "$TARGET" | cut -d: -f6)" == /home/jono ]] || { echo "Unexpected home directory"; exit 1; }
else
  sudo adduser --gecos "Jono" "$TARGET"
fi
[[ -d /home/jono && ! -L /home/jono ]] || { echo "Unexpected home directory"; exit 1; }
if ! command -v python3 >/dev/null || ! command -v firefox >/dev/null; then
  sudo apt-get update
  sudo apt-get install -y python3 firefox
fi
sudo install -d -m 0755 "$ROOT"
sudo install -m 0644 "$SOURCE_DIR/index.html" "$ROOT/index.html"
sudo install -m 0644 "$SOURCE_DIR/drum-tutor.html" "$ROOT/drum-tutor.html"
sudo install -m 0644 "$SOURCE_DIR/beat-lab.html" "$ROOT/beat-lab.html"
sudo install -m 0755 "$SOURCE_DIR/splash.py" "$ROOT/splash.py"
sudo install -m 0755 "$SOURCE_DIR/audio-setup.sh" "$ROOT/audio-setup.sh"
sudo install -m 0755 "$SOURCE_DIR/beatbox-x-bg.sh" /usr/local/sbin/beatbox-x-bg
sudo install -d -m 0755 "$ROOT/assets"
sudo cp -a "$SOURCE_DIR/assets/production-art" "$ROOT/assets/"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
cat > "$tmp/launch.py" <<'PY'
#!/usr/bin/env python3
import functools
import http.server
import pathlib
import subprocess
import sys
import threading

ROOT = pathlib.Path("/opt/jonos-beatbox")
PORT = 8765
class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if not (self.path.split("?", 1)[0] in ("/", "/index.html", "/drum-tutor.html", "/beat-lab.html") or self.path.split("?", 1)[0].startswith("/assets/production-art/")):
            self.send_error(404)
            return
        super().do_GET()
    def do_HEAD(self):
        if not (self.path.split("?", 1)[0] in ("/", "/index.html", "/drum-tutor.html", "/beat-lab.html") or self.path.split("?", 1)[0].startswith("/assets/production-art/")):
            self.send_error(404)
            return
        super().do_HEAD()
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; frame-ancestors 'none'")
        super().end_headers()
    def log_message(self, *args):
        pass
def main():
    profile = pathlib.Path.home() / ".local/share/jonos-beatbox/firefox"
    profile.mkdir(parents=True, exist_ok=True, mode=0o700)
    (profile / "chrome").mkdir(exist_ok=True)
    userjs = profile / "user.js"
    existing = userjs.read_text() if userjs.exists() else ""
    if "browser.display.background_color" not in existing:
        userjs.write_text(existing + """
user_pref(\"browser.display.background_color\", \"#070b19\");
user_pref(\"browser.display.foreground_color\", \"#f3f6ff\");
user_pref(\"browser.display.use_system_colors\", false);
user_pref(\"browser.theme.toolbar-theme\", 0);
user_pref(\"browser.theme.content-theme\", 0);
user_pref(\"browser.startup.page\", 0);
user_pref(\"browser.newtabpage.enabled\", false);
user_pref(\"toolkit.legacyUserProfileCustomizations.stylesheets\", true);
user_pref(\"browser.startup.blankWindow\", false);
user_pref(\"browser.startup.preXulSkeletonUI\", false);
""")
        userjs.chmod(0o600)
    usercss = profile / "chrome" / "userContent.css"
    if not usercss.exists():
        usercss.write_text("""@-moz-document url(\"about:blank\"), url(\"about:newtab\"), url(\"about:home\"), url-prefix(\"about:\") {
  html, body { background: #070b19 url(\"file:///opt/jonos-beatbox/wallpaper.png\") center center / cover no-repeat fixed !important; color: #f3f6ff !important; }
}
""")
        usercss.chmod(0o644)
    userchrome = profile / "chrome" / "userChrome.css"
    if not userchrome.exists():
        userchrome.write_text("""#main-window, #browser, #appcontent, #tabbrowser-tabpanels,
#tabbrowser-tabbox, browser[type=\"content\"] {
  background-color: #070b19 !important;
}
""")
        userchrome.chmod(0o644)
    handler = functools.partial(Handler, directory=str(ROOT))
    try:
        server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    except OSError:
        sys.exit("BeatBox is already open or port 8765 is occupied. Close the other instance first.")
    worker = threading.Thread(target=server.serve_forever, daemon=True)
    worker.start()
    cmd = ["firefox", "--no-remote", "--profile", str(profile)]
    if "--windowed" not in sys.argv:
        cmd += ["--kiosk"]
    cmd += ["http://127.0.0.1:8765/?lite=1&automic=1"]
    try:
        # Retry a failed browser process, but never restart an intentional clean exit.
        for attempt in range(3):
            rc = subprocess.call(cmd)
            if rc == 0 or rc < 0:
                return rc
            if attempt < 2:
                import time
                time.sleep(2 ** attempt)
        return rc
    finally:
        server.shutdown()
        server.server_close()
if __name__ == "__main__":
    sys.exit(main())
PY
cat > "$tmp/desktop-session.sh" <<'SH'
#!/usr/bin/env bash
set -u
/opt/jonos-beatbox/audio-setup.sh 2>/dev/null || true
/opt/jonos-beatbox/splash.py &
SPLASH=$!
trap 'kill $SPLASH 2>/dev/null || true' EXIT
# First login can occur before xfdesktop has created its per-monitor properties.
wall=/opt/jonos-beatbox/wallpaper.svg
if [[ -L /opt/jonos-beatbox/custom-wallpaper ]]; then wall="$(readlink -f /opt/jonos-beatbox/custom-wallpaper)"; fi
if command -v xfconf-query >/dev/null; then
  for attempt in $(seq 1 15); do
    mapfile -t keys < <(xfconf-query -c xfce4-desktop -l 2>/dev/null | grep '/last-image$' || true)
    if ((${#keys[@]})); then
      for key in "${keys[@]}"; do
        xfconf-query -c xfce4-desktop -p "$key" -s "$wall" || true
        style="${key%/last-image}/image-style"
        xfconf-query -c xfce4-desktop -p "$style" -s 5 || true
      done
      break
    fi
    sleep 1
  done
  if [[ -d /usr/share/themes/Mint-Y-Dark ]]; then
    xfconf-query -c xsettings -p /Net/ThemeName -n -t string -s Mint-Y-Dark 2>/dev/null || xfconf-query -c xsettings -p /Net/ThemeName -s Mint-Y-Dark || true
  fi
  xfconf-query -c xfwm4 -p /general/use_compositing -n -t bool -s false 2>/dev/null || xfconf-query -c xfwm4 -p /general/use_compositing -s false || true
fi
python3 /opt/jonos-beatbox/launch.py &
APP=$!
for i in $(seq 1 90); do
  if wmctrl -l 2>/dev/null | grep -q "Jono's BeatBox — Mozilla Firefox"; then
    wmctrl -a "Jono's BeatBox" 2>/dev/null || true
    break
  fi
  sleep 1
done
sleep 2
kill $SPLASH 2>/dev/null || true
wait $APP
SH
cat > "$tmp/wallpaper.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#070b19"/><stop offset="1" stop-color="#211035"/></linearGradient><linearGradient id="neon"><stop stop-color="#15d7ff"/><stop offset="1" stop-color="#ed57db"/></linearGradient></defs>
<rect width="1920" height="1080" fill="url(#bg)"/>
<g fill="none" stroke="url(#neon)" stroke-width="7" opacity=".8"><circle cx="960" cy="490" r="210"/><circle cx="960" cy="490" r="180"/><circle cx="705" cy="382" r="105"/><circle cx="1215" cy="382" r="105"/><ellipse cx="545" cy="270" rx="145" ry="25"/><ellipse cx="1375" cy="270" rx="145" ry="25"/><path d="M545 295v365m830-365v365M610 690l95-203m605 203-95-203M730 770l80-125m380 125-80-125"/></g>
<g fill="#15233e" stroke="#28cbef" stroke-width="2" opacity=".8"><rect x="185" y="475" width="35" height="185" rx="6"/><rect x="235" y="385" width="35" height="275" rx="6"/><rect x="285" y="530" width="35" height="130" rx="6"/><rect x="335" y="425" width="35" height="235" rx="6"/><rect x="1550" y="425" width="35" height="235" rx="6"/><rect x="1600" y="530" width="35" height="130" rx="6"/><rect x="1650" y="385" width="35" height="275" rx="6"/><rect x="1700" y="475" width="35" height="185" rx="6"/></g>
<text x="960" y="865" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="88" letter-spacing="9" fill="#f1f5ff">JONO'S BEATBOX</text>
<text x="960" y="930" text-anchor="middle" font-family="sans-serif" font-size="26" letter-spacing="7" fill="#6edaff">MAKE SOME NOISE</text>
</svg>
SVG
# Original lightweight fallback artwork; replace locally with the personalised artwork if desired.
sudo install -m 0644 "$tmp/wallpaper.svg" "$ROOT/wallpaper.svg"
if [[ -n "$WALLPAPER" ]]; then
  case "${WALLPAPER,,}" in *.png) extension=png;; *) extension=jpg;; esac
  sudo install -m 0644 "$WALLPAPER" "$ROOT/wallpaper.$extension"
  sudo ln -sfn "wallpaper.$extension" "$ROOT/custom-wallpaper"
fi
# Broker maintenance is separate from the three-page updater. Never enable readiness here.
lib=/usr/local/libexec/jonos-beatbox
sudo install -d -m 0755 "$lib" "$lib/external-apps"
sudo install -m 0644 "$SOURCE_DIR/tools/external-app-broker.py" "$lib/external-app-broker.py"
sudo install -m 0755 "$SOURCE_DIR/tools/external-app-session.py" "$lib/external-app-session.py"
for app in sticklab beatsense drumcraft; do
  printf '#!/bin/sh\nexec /usr/bin/python3 /usr/local/libexec/jonos-beatbox/external-app-session.py %s\n' "$app" > "$tmp/external-wrapper"
  sudo install -m 0755 "$tmp/external-wrapper" "$lib/external-apps/$app"
done
python3 "$SOURCE_DIR/tools/external-app-session.py" --prepare-launcher "$tmp/launch.py" "$tmp/secure-launch.py"
sudo install -m 0755 "$tmp/secure-launch.py" "$ROOT/launch.py"
sudo install -m 0755 "$tmp/desktop-session.sh" "$ROOT/desktop-session.sh"
cat > "$tmp/beatbox.desktop" <<'DESKTOP'
[Desktop Entry]
Type=Application
Name=Jono's BeatBox
Comment=Offline drum visualiser
Exec=python3 /opt/jonos-beatbox/launch.py
Icon=/opt/jonos-beatbox/wallpaper.svg
Terminal=false
Categories=AudioVideo;Audio;
DESKTOP
cat > "$tmp/autostart.desktop" <<'DESKTOP'
[Desktop Entry]
Type=Application
Name=Jono's BeatBox startup
Exec=/opt/jonos-beatbox/desktop-session.sh
Terminal=false
OnlyShowIn=XFCE;
DESKTOP
sudo install -d -m 0755 /usr/local/share/applications
sudo install -m 0644 "$tmp/beatbox.desktop" /usr/local/share/applications/jonos-beatbox.desktop
sudo -u "$TARGET" mkdir -p /home/jono/.config/autostart /home/jono/Desktop
sudo install -m 0644 "$tmp/autostart.desktop" "$ROOT/autostart.desktop"
sudo -u "$TARGET" install -m 0644 "$ROOT/autostart.desktop" /home/jono/.config/autostart/jonos-beatbox.desktop
sudo -u "$TARGET" install -m 0755 /usr/local/share/applications/jonos-beatbox.desktop /home/jono/Desktop/jonos-beatbox.desktop
cat > "$tmp/beatbox-mic-setup" <<'SH'
#!/bin/sh
for i in $(seq 1 20); do
  amixer -c 0 sget Capture >/dev/null 2>&1 && break
  sleep 1
done
amixer -c 0 sset 'Internal Mic Boost' 0 >/dev/null 2>&1 || true
amixer -c 0 sset 'Capture' 18 >/dev/null 2>&1 || true
SH
cat > "$tmp/jonos-beatbox-audio.service" <<'UNIT'
[Unit]
Description=Jono's BeatBox microphone gain
After=alsa-restore.service sound.target
Wants=alsa-restore.service
[Service]
Type=oneshot
ExecStart=/usr/local/sbin/beatbox-mic-setup
RemainAfterExit=yes
[Install]
WantedBy=multi-user.target
UNIT
sudo install -m 0755 "$tmp/beatbox-mic-setup" /usr/local/sbin/beatbox-mic-setup
sudo install -m 0644 "$tmp/jonos-beatbox-audio.service" /etc/systemd/system/jonos-beatbox-audio.service
sudo systemctl daemon-reload
sudo systemctl enable jonos-beatbox-audio.service
sudo /usr/local/sbin/beatbox-mic-setup
sudo alsactl store
sudo install -d -m 0755 /var/lib/jonos-beatbox
if [[ ! -f /var/lib/jonos-beatbox/original-hostname ]]; then
  hostnamectl --static | sudo tee /var/lib/jonos-beatbox/original-hostname >/dev/null
fi
if [[ ! -f /var/lib/jonos-beatbox/original-hosts ]]; then
  sudo cp -a /etc/hosts /var/lib/jonos-beatbox/original-hosts
fi
sudo hostnamectl set-hostname jonos-beatbox
# Preserve existing aliases and comments instead of rewriting the entire hosts line.
if ! getent hosts jonos-beatbox >/dev/null; then
  printf "\n127.0.1.1\tjonos-beatbox\n" | sudo tee -a /etc/hosts >/dev/null
fi
if ((AUTO)); then
  [[ -d /etc/lightdm ]] || { echo "LightDM not found; auto-login not configured."; exit 1; }
  sudo install -d -m 0755 /etc/lightdm/lightdm.conf.d
  printf '[Seat:*]\nautologin-user=jono\nautologin-user-timeout=0\ndisplay-setup-script=/usr/local/sbin/beatbox-x-bg\n' > "$tmp/lightdm.conf"
  sudo install -m 0644 "$tmp/lightdm.conf" /etc/lightdm/lightdm.conf.d/90-jonos-beatbox.conf
  sudo install -d -m 0755 /etc/lightdm/lightdm-gtk-greeter.conf.d
  cat > "$tmp/lightdm-greeter.conf" <<'CONF'
[greeter]
background=/opt/jonos-beatbox/wallpaper.png
user-background=false
theme-name=Mint-Y-Dark
CONF
  sudo install -m 0644 "$tmp/lightdm-greeter.conf" /etc/lightdm/lightdm-gtk-greeter.conf.d/90-jonos-beatbox.conf
fi
echo "Drive and memory overview (read-only):"
lsblk -o NAME,SIZE,ROTA,TYPE,MODEL || true
free -h || true
echo "Installed. Log out and choose Jono, or reboot if --autologin was selected."
echo "Start microphone once in Firefox and allow access to 127.0.0.1 only."
echo "Alt+F4 closes BeatBox; log out to return to your administrator."
echo "If Firefox fails, use the desktop shortcut or run python3 /opt/jonos-beatbox/launch.py --windowed in Jono’s terminal."
echo "To disable auto-start, remove /home/jono/.config/autostart/jonos-beatbox.desktop as admin."
echo "To disable auto-login, remove /etc/lightdm/lightdm.conf.d/90-jonos-beatbox.conf as admin."
