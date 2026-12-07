#!/usr/bin/env bash
# Tests for update-offline.sh (master backlog task 34).
# Builds a stub bundle and exercises a real update + rollback cycle against
# temporary directories, so no root, no Linux and no real /opt are needed.
set -uo pipefail

cd -- "$(dirname -- "$0")/.." || exit 1
REPO=$(pwd)
T=$(mktemp -d); trap 'rm -rf -- "$T"' EXIT
pass=0; fail=0
check() { if [ "$2" -eq 0 ]; then printf 'PASS: %s\n' "$1"; pass=$((pass+1)); else printf 'FAIL: %s\n' "$1"; fail=$((fail+1)); fi; }
sum() { if command -v sha256sum >/dev/null 2>&1; then sha256sum "$@"; else shasum -a 256 "$@"; fi; }

echo "== update and rollback =="

bash -n update-offline.sh; check "update-offline.sh passes bash -n" $?

grep -Eq '(^|[^a-z])(dd|mkfs[.a-z]*|parted|sgdisk|wipefs|fdisk|sfdisk)([^a-z]|$)' update-offline.sh && rc=0 || rc=1
[ "$rc" -ne 0 ]; check "contains no disk-destructive commands" $?

BEATBOX_TESTING=1 bash update-offline.sh --nonsense >/dev/null 2>&1 && rc=0 || rc=1
[ "$rc" -ne 0 ]; check "unknown argument is rejected" $?

# --- build a stub bundle -----------------------------------------------------
B="$T/src/bundle"; mkdir -p "$B/assets"
printf '<html>new</html>\n' > "$B/index.html"
printf '#!/usr/bin/env bash\nexit 0\n' > "$B/verify-linux.sh"
# Stub installer: records that it ran, into the test root.
cat > "$B/setup-linux.sh" <<'STUB'
#!/usr/bin/env bash
echo "NEW" > "${BEATBOX_ROOT:?}/marker.txt"
STUB
printf 'x' > "$B/assets/Jonos-BeatBox-Wallpaper.png"
cp "$REPO/install-offline.sh" "$B/install-offline.sh"
chmod +x "$B"/*.sh
( cd "$B" && find . -type f ! -name SHA256SUMS -print | sort | while IFS= read -r f; do sum "$f"; done > SHA256SUMS )
TGZ="$T/jonos-beatbox-offline-abc1234.tar.gz"
( cd "$T/src" && tar -czf "$TGZ" bundle )

# --- fake installed state ----------------------------------------------------
ROOT="$T/opt"; STATE="$T/state"
mkdir -p "$ROOT" "$STATE"
printf 'OLD\n' > "$ROOT/marker.txt"

export BEATBOX_TESTING=1 BEATBOX_ROOT="$ROOT" BEATBOX_STATE="$STATE"

# Empty registry behaviour
out=$(bash update-offline.sh --list 2>&1); check "--list reports no backups initially" $([ "$(grep -c 'No backups yet' <<<"$out")" -ge 1 ]; echo $?)
bash update-offline.sh --rollback >/dev/null 2>&1 && rc=0 || rc=1
[ "$rc" -ne 0 ]; check "--rollback with no backups fails cleanly" $?

# Dry run changes nothing
out=$(bash update-offline.sh --bundle "$TGZ" --dry-run 2>&1); code=$?
[ "$code" -eq 0 ]; check "dry run exits 0" $?
grep -qi "DRY RUN" <<<"$out"; check "dry run announces itself" $?
[ "$(cat "$ROOT/marker.txt")" = "OLD" ]; check "dry run left the application untouched" $?
[ ! -d "$STATE/backups" ] || [ -z "$(ls -A "$STATE/backups" 2>/dev/null)" ]; check "dry run created no backup" $?

# Real update
out=$(bash update-offline.sh --bundle "$TGZ" --yes 2>&1); code=$?
[ "$code" -eq 0 ]; check "update exits 0" $?
[ "$(cat "$ROOT/marker.txt")" = "NEW" ]; check "update installed the new version" $?
n=$(ls -1d "$STATE/backups"/*/ 2>/dev/null | wc -l | tr -d ' ')
[ "$n" -ge 1 ]; check "a backup directory was created" $?
grep -rl OLD "$STATE/backups" >/dev/null 2>&1; check "the backup contains the previous version" $?
[ "$(cat "$STATE/version" 2>/dev/null)" = "abc1234" ]; check "version stamp recorded from the bundle name" $?

# Rollback restores the previous version
out=$(bash update-offline.sh --rollback --yes 2>&1); code=$?
[ "$code" -eq 0 ]; check "rollback exits 0" $?
[ "$(cat "$ROOT/marker.txt")" = "OLD" ]; check "rollback restored the previous version" $?

# Tampered bundle is refused before any change
BAD="$T/bad"; mkdir -p "$BAD"; tar -xzf "$TGZ" -C "$BAD"
printf '\n/* tampered */\n' >> "$BAD/bundle/index.html"
( cd "$BAD" && tar -czf "$T/jonos-beatbox-offline-deadbeef.tar.gz" bundle )
printf 'NEW\n' > "$ROOT/marker.txt"
out=$(bash update-offline.sh --bundle "$T/jonos-beatbox-offline-deadbeef.tar.gz" --yes 2>&1); code=$?
[ "$code" -ne 0 ]; check "tampered bundle is refused" $?
[ "$(cat "$ROOT/marker.txt")" = "NEW" ]; check "a refused update changes nothing" $?

echo
echo "passed: $pass   failed: $fail"
[ "$fail" -eq 0 ]
