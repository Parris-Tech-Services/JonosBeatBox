#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR=$(cd -- "$(dirname -- "$0")/.." && pwd)
bash -n "$ROOT_DIR/tools/asus-usb-install.sh"
source "$ROOT_DIR/tools/asus-usb-install.sh"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
HERE="$tmp"
printf '#!/bin/bash\n[[ $1 == prepare ]]\n' > "$HERE/bb.sh"
INSTALLER=$(hash "$HERE/bb.sh")
printf 'archive fixture\n' > "$HERE/beatbox.tar.gz"
media
printf 'candidate fixture\n' > "$HERE/creature-40-integrated-candidate.zip"
ZIP=$(hash "$HERE/creature-40-integrated-candidate.zip")
media
printf 'corrupt\n' >> "$HERE/creature-40-integrated-candidate.zip"
if (media); then echo 'tampered candidate accepted'; exit 1; fi
rm "$HERE/creature-40-integrated-candidate.zip"
printf 'corrupt\n' >> "$HERE/bb.sh"
if (media); then echo 'tampered installer accepted'; exit 1; fi
printf '#!/bin/bash\n[[ $1 == prepare ]]\n' > "$HERE/bb.sh"
rm "$HERE/beatbox.tar.gz"
if (media); then echo 'missing archive accepted'; exit 1; fi
if (target); then echo 'non-ASUS CI host accepted'; exit 1; fi
report > "$tmp/report"
grep -q 'No serials, IPs or recordings collected' "$tmp/report"
# Run exact low-spec preference code without sudo in an isolated fake home.
awk '/^ sudo -H -u jono python3/ {capture=1;next} capture && /^PY$/ {exit} capture {print}' "$ROOT_DIR/tools/asus-usb-install.sh" > "$tmp/profile.py"
test -s "$tmp/profile.py"
HOME="$tmp/home" python3 "$tmp/profile.py"
pref="$tmp/home/.local/share/jonos-beatbox/firefox/user.js"
grep -Fx 'user_pref("ui.prefersReducedMotion", 1);' "$pref"
before=$(hash "$pref")
HOME="$tmp/home" python3 "$tmp/profile.py"
[[ $(hash "$pref") == "$before" ]]
printf 'user_pref("ui.prefersReducedMotion", 0);\n' > "$pref"
before=$(hash "$pref")
HOME="$tmp/home" python3 "$tmp/profile.py"
[[ $(hash "$pref") == "$before" ]]
rm "$pref"
printf 'user_pref("ui.prefersReducedMotion", 0);\n' > "$(dirname "$pref")/prefs.js"
HOME="$tmp/home" python3 "$tmp/profile.py"
[[ ! -e "$pref" ]]
ln -s /dev/null "$pref"
if HOME="$tmp/home" python3 "$tmp/profile.py"; then echo 'symlink accepted'; exit 1; fi
echo "PASS: syntax, USB hash rejection, missing archive, host guard, local report, isolated profile default/idempotency/preservation/symlink rejection"
