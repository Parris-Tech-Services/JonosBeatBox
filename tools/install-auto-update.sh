#!/usr/bin/env bash
# One-time installation by the owner of the physical deployment. Use a reviewed local checkout.
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "Run this reviewed local installer with sudo."; exit 1; }
[[ $# -eq 1 && $1 == --enable ]] || { echo "Usage: sudo bash tools/install-auto-update.sh --enable"; exit 2; }
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
root=/opt/jonos-beatbox
managed=$root/managed
account=beatbox-update
lib=/usr/local/libexec/jonos-beatbox
fail(){ echo "ERROR: $*" >&2; exit 1; }
[[ -d $root && ! -L $root && -f $root/launch.py ]] || fail "Install and verify BeatBox first."
# The physical deployment owner must integrate the Studio before enabling updates.
grep -qF '"/drum-tutor.html"' "$root/launch.py" || grep -qF "'/drum-tutor.html'" "$root/launch.py" || fail "Local launcher must explicitly allow /drum-tutor.html first."
grep -qF '"/beat-lab.html"' "$root/launch.py" || grep -qF "'/beat-lab.html'" "$root/launch.py" || fail "Local launcher must explicitly allow /beat-lab.html first."
[[ -f $root/index.html && -f $root/drum-tutor.html && -f $root/beat-lab.html ]] || fail "Install all three verified app pages first."
[[ -f $source_dir/auto-update.py && ! -L $source_dir/auto-update.py ]] || fail "Missing reviewed updater source."
command -v systemctl >/dev/null
command -v python3 >/dev/null
if getent passwd "$account" >/dev/null; then
  [[ $(getent passwd "$account" | cut -d: -f7) == /usr/sbin/nologin ]] || fail "Unexpected existing service account."
  [[ $(id -gn "$account") == "$account" && $(id -Gn "$account") == "$account" ]] || fail "Unexpected service account groups."
else
  useradd --system --user-group --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin "$account"
fi
if [[ ! -e $managed ]]; then
  [[ ! -L $root/index.html && ! -L $root/drum-tutor.html && ! -L $root/beat-lab.html ]] || fail "Unexpected app symlinks."
  # Create baseline with the exact installed bytes, before changing the served paths.
  install -d -m 0755 "$managed/releases/0-local-baseline"
  for f in index.html drum-tutor.html beat-lab.html; do
    install -m 0644 "$root/$f" "$managed/releases/0-local-baseline/$f"
  done
  python3 - "$managed/releases/0-local-baseline" <<'PY'
import hashlib, json, sys
from pathlib import Path
p = Path(sys.argv[1])
files = {}
for name in ("index.html", "drum-tutor.html", "beat-lab.html"):
    b = (p / name).read_bytes()
    if not b or not b.lstrip().lower().startswith(b"<!doctype html>"):
        raise SystemExit("Invalid installed HTML: " + name)
    files[name] = {"sha256": hashlib.sha256(b).hexdigest(), "size": len(b)}
(p / "release.json").write_text(json.dumps({"schema": 1, "sequence": 0, "commit": "local-baseline", "files": files}, indent=2) + "\n")
PY
  ln -s releases/0-local-baseline "$managed/current"
  printf '0\n' > "$managed/highest"
  chown -R "$account:$account" "$managed"
else
  [[ -d $managed && ! -L $managed && -L $managed/current && $(stat -c %U "$managed") == "$account" ]] || fail "Unexpected managed directory; inspect manually."
fi
# The app files are read-only to Jono. Both resolve through one atomic release pointer.
# A stopped browser is recommended for this one-time migration.
for f in index.html drum-tutor.html beat-lab.html; do
  [[ -f $managed/current/$f ]] || fail "Incomplete current release."
  if [[ -L $root/$f ]]; then
    [[ $(readlink "$root/$f") == "managed/current/$f" ]] || fail "Unexpected app link."
  else
    cmp -s "$root/$f" "$managed/current/$f" || fail "Baseline changed; inspect before migration."
    tmp="$root/.$f.update-link"
    [[ ! -e $tmp && ! -L $tmp ]] || fail "Unexpected temporary link."
    ln -s "managed/current/$f" "$tmp"
    mv -T "$tmp" "$root/$f"
  fi
done
install -d -m 0755 "$lib"
install -m 0644 "$source_dir/auto-update.py" "$lib/auto-update.py"
cat > /etc/systemd/system/jonos-beatbox-update.service <<'UNIT'
[Unit]
Description=Jono's BeatBox verified application update
After=network-online.target
[Service]
Type=oneshot
User=beatbox-update
Group=beatbox-update
ExecStart=/usr/bin/python3 /usr/local/libexec/jonos-beatbox/auto-update.py check
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictSUIDSGID=yes
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6
ReadWritePaths=/opt/jonos-beatbox/managed
UMask=0022
Nice=10
IOSchedulingClass=idle
TimeoutStartSec=180
UNIT
cat > /etc/systemd/system/jonos-beatbox-update.timer <<'UNIT'
[Unit]
Description=Check BeatBox stable releases every five minutes
[Timer]
OnBootSec=2min
OnUnitInactiveSec=5min
RandomizedDelaySec=20s
AccuracySec=30s
Unit=jonos-beatbox-update.service
[Install]
WantedBy=timers.target
UNIT
sudo -u "$account" /usr/bin/python3 "$lib/auto-update.py" status
systemctl daemon-reload
systemctl enable --now jonos-beatbox-update.timer
systemctl list-timers jonos-beatbox-update.timer --no-pager
echo "Updater installed. Verify a real release, rollback, and the next kiosk launch before acceptance."
