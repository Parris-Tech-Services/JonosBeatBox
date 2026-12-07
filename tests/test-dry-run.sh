#!/usr/bin/env bash
# Test only the pre-privilege execution path, never execute installer mutations.
set -euo pipefail
source_file=${1:-$(cd "$(dirname "$0")/.." && pwd)/setup-linux.sh}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/bin" "$work/source"
# Preserve the actual code up to the first privileged action; append a trap.
awk '/^sudo -v$/ {exit} {print}' "$source_file" > "$work/setup.sh"
cat >> "$work/setup.sh" <<'SH'
echo 'MUTATION BOUNDARY REACHED' >&2
exit 97
SH
cat > "$work/source/preflight-linux.sh" <<'SH'
#!/usr/bin/env bash
if [[ ${FAIL_PREFLIGHT:-0} == 1 ]]; then echo 'fixture preflight refused'; exit 1; fi
printf 'fixture preflight: auto=%s\n' "$1"
SH
cat > "$work/bin/sudo" <<'SH'
#!/bin/sh
echo 'SUDO INVOKED' >&2
exit 98
SH
chmod +x "$work/bin/sudo"
touch "$work/art.png" "$work/art.txt"
export PATH="$work/bin:$PATH"
count=0
ok() { local expected=$1 output; shift; output=$(bash "$work/setup.sh" "$@" 2>&1) || { echo "$output"; return 1; }; grep -Fq "$expected" <<< "$output"; if grep -Eq 'SUDO INVOKED|MUTATION BOUNDARY REACHED' <<< "$output"; then echo "$output"; return 1; fi; count=$((count+1)); }
reject() { local expected=$1 output; shift; if output=$(bash "$work/setup.sh" "$@" 2>&1); then echo 'Unexpected success'; return 1; fi; grep -Fq "$expected" <<< "$output"; if grep -Eq 'SUDO INVOKED|MUTATION BOUNDARY REACHED' <<< "$output"; then echo "$output"; return 1; fi; count=$((count+1)); }
ok 'DRY RUN COMPLETE' --source "$work/source" --dry-run
ok 'Login: do not change existing autologin configuration.' --source "$work/source" --dry-run
ok 'Login: configure LightDM autologin for jono.' --source "$work/source" --dry-run --autologin
ok 'Wallpaper: use supplied local PNG/JPEG.' --source "$work/source" --dry-run --wallpaper "$work/art.png"
ok 'Wallpaper: use existing custom artwork' --source "$work/source" --dry-run
ok 'Usage:' --help
reject 'Usage:' --wallpaper
reject 'Usage:' --wallpaper --dry-run
reject 'Usage:' --source --dry-run
reject 'Usage:' --bad-option
reject 'Wallpaper must be PNG or JPEG' --source "$work/source" --dry-run --wallpaper "$work/art.txt"
FAIL_PREFLIGHT=1 reject 'fixture preflight refused' --source "$work/source" --dry-run
reject 'preflight-linux.sh missing' --source "$work" --dry-run
printf 'PASS: %s dry-run and argument cases; no privileged action reached.\n' "$count"
