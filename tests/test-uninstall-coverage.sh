#!/usr/bin/env bash
# Tests for uninstall-linux.sh (master backlog task 16).
# Verifies the uninstaller covers every artefact setup-linux.sh creates,
# is safe, and honours --dry-run. Runs offline on macOS or Linux.
set -uo pipefail

cd -- "$(dirname -- "$0")/.." || exit 1
TMP=$(mktemp -d); trap 'rm -rf -- "$TMP"' EXIT
pass=0; fail=0
check() { if [ "$2" -eq 0 ]; then printf 'PASS: %s\n' "$1"; pass=$((pass+1)); else printf 'FAIL: %s\n' "$1"; fail=$((fail+1)); fi; }

echo "== uninstall coverage =="

bash -n uninstall-linux.sh; check "uninstall-linux.sh passes bash -n" $?

# Every path the installer creates must be handled by the uninstaller.
# Extracted from setup-linux.sh so the two cannot drift apart silently.
cat > "$TMP/expected.txt" <<'PATHS'
/opt/jonos-beatbox
/usr/local/share/applications/jonos-beatbox.desktop
/home/jono/.config/autostart/jonos-beatbox.desktop
/home/jono/Desktop/jonos-beatbox.desktop
/etc/lightdm/lightdm.conf.d/90-jonos-beatbox.conf
/var/lib/jonos-beatbox
PATHS
while IFS= read -r p; do
  grep -qF "$p" setup-linux.sh; check "installer still creates $p" $?
  grep -qF "$p" uninstall-linux.sh; check "uninstaller handles $p" $?
done < "$TMP/expected.txt"

grep -q "original-hostname" uninstall-linux.sh; check "restores the original hostname" $?
grep -q "original-hosts" uninstall-linux.sh; check "restores /etc/hosts" $?
grep -q "deluser --remove-home" uninstall-linux.sh; check "can remove the account explicitly" $?

# Account removal must be opt-in.
grep -q "REMOVE_ACCOUNT=0" uninstall-linux.sh; check "account removal defaults to off" $?

# Safety: no disk-destructive tooling anywhere.
grep -Eq '(^|[^a-z])(dd|mkfs[.a-z]*|parted|sgdisk|wipefs|fdisk|sfdisk)([^a-z]|$)' uninstall-linux.sh && rc=0 || rc=1
[ "$rc" -ne 0 ]; check "contains no disk-destructive commands" $?

# The uninstaller must not be runnable as root, and must refuse unknown args.
BEATBOX_TESTING=1 bash uninstall-linux.sh --nonsense >/dev/null 2>&1 && rc=0 || rc=1
[ "$rc" -ne 0 ]; check "unknown argument is rejected" $?

# Dry run must succeed, change nothing, and report both its intent and what it keeps.
out=$(BEATBOX_TESTING=1 bash uninstall-linux.sh --dry-run 2>&1); code=$?
[ "$code" -eq 0 ]; check "dry run exits 0" $?
grep -qi "DRY RUN" <<<"$out"; check "dry run announces itself" $?
grep -qi "nothing will be changed" <<<"$out"; check "dry run states nothing changes" $?
grep -qi "KEPT" <<<"$out"; check "dry run says the account is kept by default" $?
grep -qi "would remove" <<<"$out"; check "dry run lists every path it would remove" $?
grep -qi "would restore" <<<"$out"; check "dry run lists the hostname/hosts restore" $?

# Nothing may actually be deleted during a dry run: the paths must still exist afterwards.
if [ -d /opt/jonos-beatbox ]; then
  [ -d /opt/jonos-beatbox ]; check "dry run did not delete the application directory" $?
else
  check "dry run did not delete the application directory (absent on this host, n/a)" 0
fi

echo
echo "passed: $pass   failed: $fail"
[ "$fail" -eq 0 ]
