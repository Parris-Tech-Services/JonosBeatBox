#!/usr/bin/env bash
# Tests for tools/identify-disks.sh (master backlog task 1).
# Runs entirely offline by substituting a fake `lsblk` that replays fixtures,
# so the classification logic is exercised without Linux or real disks.
set -uo pipefail

cd -- "$(dirname -- "$0")/.."
REPO_DIR=$(pwd)
SCRIPT="$REPO_DIR/tools/identify-disks.sh"
FIXTURES="$REPO_DIR/tests/fixtures"
TMP=$(mktemp -d)
trap 'rm -rf -- "$TMP"' EXIT
pass=0; fail=0

# Fake lsblk: ignores flags and replays $FIXTURE.
cat > "$TMP/lsblk" <<'STUB'
#!/usr/bin/env bash
cat "$FIXTURE"
STUB
chmod +x "$TMP/lsblk"

run() { # run <fixture> [args...]
  local fixture="$1"; shift
  FIXTURE="$FIXTURES/$fixture" PATH="$TMP:$PATH" bash "$SCRIPT" "$@" 2>&1
}

check() { # check <description> <condition-result>
  if [ "$2" -eq 0 ]; then
    printf 'PASS: %s\n' "$1"; pass=$((pass + 1))
  else
    printf 'FAIL: %s\n' "$1"; fail=$((fail + 1))
  fi
}

echo "== identify-disks.sh =="

# 1. Installed system: one internal SATA HDD, no install media.
out=$(run lsblk-installed.json); code=$?
[ "$code" -eq 0 ]; check "installed system exits 0" $?
grep -q "OS DISK CANDIDATE" <<<"$out"; check "installed: sda classed as OS disk candidate" $?
grep -q "/dev/sda .*WDC WD5000LPCX" <<<"$out"; check "installed: model reported" $?
grep -q "WX41A1234567" <<<"$out"; check "installed: serial reported" $?
grep -q "No installation media is attached" <<<"$out"; check "installed: absence of media stated" $?

# 2. Live session booted from the 120 GB USB: media and target must be distinct.
out=$(run lsblk-live-usb.json); code=$?
[ "$code" -eq 0 ]; check "live session exits 0" $?
grep -q "/dev/sda .*INSTALL MEDIA" <<<"$out"; check "live: USB Expansion classed as install media" $?
grep -q "/dev/sdb .*OS DISK CANDIDATE" <<<"$out"; check "live: internal HDD classed as OS disk" $?
grep -q "The OS disk is:" <<<"$out" && grep -A1 "The OS disk is:" <<<"$out" | grep -q "/dev/sdb"
check "live: recommendation names sdb, never the media" $?
grep -q "Never choose it as an installation destination" <<<"$out"; check "live: warns against selecting the media" $?

# 3. Two internal disks must be refused, never silently guessed.
out=$(run lsblk-ambiguous.json); code=$?
[ "$code" -eq 2 ]; check "ambiguous: exits 2" $?
grep -qi "ambiguous" <<<"$out"; check "ambiguous: verdict says ambiguous" $?
grep -q "The OS disk is:" <<<"$out" && rc=0 || rc=1
[ "$rc" -ne 0 ]; check "ambiguous: makes no OS-disk recommendation" $?

# 4. JSON mode must be valid JSON with matching exit semantics.
out=$(run lsblk-live-usb.json --json); code=$?
[ "$code" -eq 0 ]; check "json mode exits 0" $?
echo "$out" | python3 -c 'import json,sys; d=json.load(sys.stdin); sys.exit(0 if d["os_disk_candidates"][0]["name"]=="sdb" and d["install_media"][0]["name"]=="sda" else 1)'
check "json mode: media=sda, os_disk=sdb" $?

# 5. A disk with an unknown transport must never be auto-selected.
out=$(run lsblk-ambiguous.json --json); echo "$out" | python3 -c '
import json,sys
d=json.load(sys.stdin)
names={c["name"] for c in d["os_disk_candidates"]}
sys.exit(0 if names=={"sda","sdb"} else 1)'; check "json mode: both candidates reported" $?

echo
echo "passed: $pass   failed: $fail"
[ "$fail" -eq 0 ]
