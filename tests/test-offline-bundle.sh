#!/usr/bin/env bash
# Tests for the offline bundle tooling (master backlog task 18).
# Runs on macOS or Linux with no internet and no block devices.
set -uo pipefail

cd -- "$(dirname -- "$0")/.." || exit 1
REPO=$(pwd)
TMP=$(mktemp -d)
trap 'rm -rf -- "$TMP"' EXIT
pass=0; fail=0
check() { if [ "$2" -eq 0 ]; then printf 'PASS: %s\n' "$1"; pass=$((pass+1)); else printf 'FAIL: %s\n' "$1"; fail=$((fail+1)); fi; }
sumcheck() { if command -v sha256sum >/dev/null 2>&1; then sha256sum -c --quiet SHA256SUMS; else shasum -a 256 -c SHA256SUMS 2>/dev/null | grep -v ': OK$'; [ ${PIPESTATUS[0]} -eq 0 ]; fi; }

echo "== offline bundle =="

# 1. Build
out=$(bash tools/make-offline-bundle.sh "$TMP" 2>&1); code=$?
[ "$code" -eq 0 ]; check "make-offline-bundle.sh exits 0" $?
TGZ=$(printf '%s\n' "$out" | awk '/^bundle : /{print $3}')
[ -f "$TGZ" ]; check "archive was created" $?

# 2. Contents
tar tzf "$TGZ" > "$TMP/list.txt" 2>/dev/null
grep -q '^bundle/index.html$' "$TMP/list.txt";      check "contains index.html" $?
grep -q '^bundle/setup-linux.sh$' "$TMP/list.txt";  check "contains setup-linux.sh" $?
grep -q '^bundle/SHA256SUMS$' "$TMP/list.txt";      check "contains SHA256SUMS" $?
grep -q '^bundle/README-OFFLINE.txt$' "$TMP/list.txt"; check "contains offline README" $?
grep -q '/\.git/' "$TMP/list.txt" && rc=0 || rc=1
[ "$rc" -ne 0 ]; check "excludes .git" $?

# 3. Checksums verify on a clean extraction
mkdir -p "$TMP/ok" && tar -xzf "$TGZ" -C "$TMP/ok"
( cd "$TMP/ok/bundle" && sumcheck ); check "SHA256SUMS verifies on a clean bundle" $?

# 4. Tampering is detected
mkdir -p "$TMP/bad" && tar -xzf "$TGZ" -C "$TMP/bad"
printf '\n/* tampered */\n' >> "$TMP/bad/bundle/index.html"
( cd "$TMP/bad/bundle" && sumcheck ) >/dev/null 2>&1 && rc=0 || rc=1
[ "$rc" -ne 0 ]; check "SHA256SUMS catches a tampered file" $?

# 5. install-offline.sh verifies a good bundle and installs nothing
BEATBOX_TESTING=1 bash install-offline.sh --bundle "$TGZ" --verify-only >"$TMP/vo.log" 2>&1
[ $? -eq 0 ]; check "--verify-only succeeds on a good bundle" $?
grep -qi "Verification only" "$TMP/vo.log"; check "--verify-only reports that nothing was installed" $?
grep -qi "all files match" "$TMP/vo.log";   check "--verify-only confirms checksums" $?

# 6. install-offline.sh refuses a corrupted bundle
BADTGZ="$TMP/bad.tar.gz"
( cd "$TMP/bad" && tar -czf "$BADTGZ" bundle )
out=$(BEATBOX_TESTING=1 bash install-offline.sh --bundle "$BADTGZ" --verify-only 2>&1); code=$?
[ "$code" -ne 0 ]; check "corrupted bundle is refused (non-zero exit)" $?
grep -qi "integrity check FAILED" <<<"$out"; check "corrupted bundle reports integrity failure" $?

# 7. Safety: neither script may reference destructive disk tools
for f in install-offline.sh tools/make-offline-bundle.sh; do
  grep -Eq '(^|[^a-z])(dd|mkfs[.a-z]*|parted|sgdisk|wipefs|fdisk|sfdisk)([^a-z]|$)' "$f" && rc=0 || rc=1
  [ "$rc" -ne 0 ]; check "$f contains no disk-destructive commands" $?
done

# 8. install-offline.sh rejects unknown arguments
BEATBOX_TESTING=1 bash install-offline.sh --nonsense >/dev/null 2>&1 && rc=0 || rc=1
[ "$rc" -ne 0 ]; check "unknown argument is rejected" $?

# 9. Syntax
bash -n install-offline.sh && bash -n tools/make-offline-bundle.sh; check "both scripts pass bash -n" $?

echo
echo "passed: $pass   failed: $fail"
[ "$fail" -eq 0 ]
