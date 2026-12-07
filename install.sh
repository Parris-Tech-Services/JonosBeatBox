#!/usr/bin/env bash
# Run as your separate Linux Mint administrator, not root.
set -euo pipefail
[[ $EUID -ne 0 ]] || { echo "Run without sudo."; exit 1; }
grep -qx 'ID=linuxmint' /etc/os-release || { echo "Linux Mint required."; exit 1; }
[[ "$(findmnt -n -o FSTYPE /)" != overlay ]] || { echo "Boot the installed Mint system, not the live installer."; exit 1; }
command -v python3 >/dev/null
command -v wget >/dev/null
ref=72d13d93155989063363ee27293d09f9bd9697d9
base="https://raw.githubusercontent.com/Parris-Tech-Services/JonosBeatBox/$ref"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
cd "$work"
for file in setup-linux.sh verify-linux.sh index.html diagnose-linux.sh; do
  wget --https-only -q -O "$file" "$base/$file"
done
python3 - <<'PY'
from pathlib import Path
from hashlib import sha1
expected = {
    "setup-linux.sh": "d5b1e865ce65094ef550d6b5db4c32edccd11bcc",
    "verify-linux.sh": "21d87080a1b1dcee3f40770e500febb7bb4a2693",
    "index.html": "b9b3bb9ba02e9b962fa2eb5ef0f92e34fa2708ef",
    "diagnose-linux.sh": "26b8a56da7c379d1397b9666d5f625feb13ad57f",
}
for name, digest in expected.items():
    data = Path(name).read_bytes()
    actual = sha1(f"blob {len(data)}\0".encode() + data).hexdigest()
    if actual != digest:
        raise SystemExit(f"Integrity check failed: {name}")
print("Pinned Git blob integrity checks passed.")
PY
bash verify-linux.sh
bash -n diagnose-linux.sh
bash diagnose-linux.sh
args=(--autologin)
manual=0
# Pass --manual-login to omit automatic login; pass --wallpaper with an absolute image path if desired.
while (($#)); do
  case "$1" in
    --manual-login) manual=1; shift ;;
    --wallpaper) [[ $# -ge 2 && "$2" = /* ]] || { echo "Supply an absolute wallpaper path."; exit 2; }; args+=(--wallpaper "$2"); shift 2 ;;
    --dry-run) args+=(--dry-run); shift ;;
    *) echo "Unknown argument: $1"; exit 2 ;;
  esac
done
if ((manual)); then args=("${args[@]:1}"); fi
bash setup-linux.sh "${args[@]}"
