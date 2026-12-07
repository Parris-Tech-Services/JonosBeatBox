#!/usr/bin/env bash
# VM lifecycle test (master backlog task 17).
#
# Exercises the REAL installer end to end inside a disposable Linux VM:
#   fresh install -> reinstall -> offline update -> rollback -> uninstall
#
# SAFETY: this creates users, writes /opt and changes the hostname. It must
# only ever run inside a throwaway VM. It refuses to run unless
# BEATBOX_VM_TESTING=1 is set AND there is no existing /opt/jonos-beatbox.
set -uo pipefail

[ "${BEATBOX_VM_TESTING:-0}" = "1" ] || { echo "Refusing to run. Set BEATBOX_VM_TESTING=1 in a disposable VM only." >&2; exit 1; }
[ -e /opt/jonos-beatbox ] && { echo "Refusing: /opt/jonos-beatbox already exists (looks like a real install)." >&2; exit 1; }
[ "$(id -u)" -ne 0 ] || { echo "Refusing to run as root; use a normal user with sudo." >&2; exit 1; }

REPO=$(cd -- "$(dirname -- "$0")/.." && pwd)
cd "$REPO" || exit 1
pass=0; fail=0
expect() { if [ "$2" -eq 0 ]; then printf 'PASS: %s\n' "$1"; pass=$((pass+1)); else printf 'FAIL: %s\n' "$1"; fail=$((fail+1)); fi; }
section() { printf '\n=== %s ===\n' "$*"; }

# --- environment stubs (Xfce/Mint identity only) -----------------------------
STUBS=$(mktemp -d); export PATH="$STUBS:$PATH"
printf '#!/usr/bin/env bash\nexit 0\n' > "$STUBS/xfconf-query"
printf '#!/usr/bin/env bash\necho "xfce4-session 4.18.3 (Xfce 4.18)"\n' > "$STUBS/xfce4-session"
printf '#!/usr/bin/env bash\nexit 0\n' > "$STUBS/firefox"
chmod +x "$STUBS"/*
# sudo -v demands a password even with NOPASSWD, so a non-interactive run can
# never satisfy it. This shim no-ops validate mode only (emulating a human who
# has already authenticated) and passes every other call straight through.
REAL_SUDO=$(PATH=/usr/bin:/bin:/usr/sbin:/sbin command -v sudo)
cat > "$STUBS/sudo" <<SHIM
#!/usr/bin/env bash
case "\${1:-}" in
  -v|--validate) exit 0 ;;
esac
exec "$REAL_SUDO" "\$@"
SHIM
chmod +x "$STUBS/sudo"
sudo cp /etc/os-release /etc/os-release.vmtest-backup
cleanup() {
  sudo mv -f /etc/os-release.vmtest-backup /etc/os-release 2>/dev/null || true
  rm -rf -- "$STUBS"
}
trap cleanup EXIT
sudo sed -i 's/^ID=ubuntu/ID=linuxmint/; s/^VERSION_ID=.*/VERSION_ID="22.3"/' /etc/os-release
sudo gpasswd -a "$(id -un)" sudo >/dev/null 2>&1 || true
if ! id -nG | tr ' ' '\n' | grep -qx sudo; then
  [ "${BEATBOX_VM_REEXEC:-0}" = "1" ] && { echo "Cannot obtain sudo group membership." >&2; exit 1; }
  exec sg sudo -c "BEATBOX_VM_REEXEC=1 BEATBOX_VM_TESTING=1 PATH=$STUBS:\$PATH bash $REPO/tests/test-vm-lifecycle.sh"
fi

# Pre-create Jono's account so the installer's interactive adduser is skipped.
id jono >/dev/null 2>&1 || sudo useradd -m -s /bin/bash jono
jono_home=$(getent passwd jono | cut -d: -f6)

ORIGINAL_HOST=$(hostname)

# --- 1. fresh install --------------------------------------------------------
section "1. FRESH INSTALL"
out=$(bash setup-linux.sh --wallpaper assets/Jonos-BeatBox-Wallpaper.png 2>&1); code=$?
[ "$code" -eq 0 ]; expect "installer exits 0 (got $code)" $?
printf '%s\n' "$out" | tail -4 | sed 's/^/    /'
[ -f /opt/jonos-beatbox/index.html ];                                      expect "app index.html installed" $?
[ -f /opt/jonos-beatbox/launch.py ];                                       expect "launcher installed" $?
[ -x /opt/jonos-beatbox/desktop-session.sh ];                              expect "session script is executable" $?
[ -f /opt/jonos-beatbox/wallpaper.png ] || [ -f /opt/jonos-beatbox/wallpaper.jpg ] || [ -f /opt/jonos-beatbox/custom-wallpaper ]
expect "custom wallpaper installed" $?
[ -f /usr/local/share/applications/jonos-beatbox.desktop ];                expect "application menu entry installed" $?
sudo test -f "$jono_home/.config/autostart/jonos-beatbox.desktop";          expect "autostart entry installed for jono" $?
sudo test -f "$jono_home/Desktop/jonos-beatbox.desktop";                    expect "desktop shortcut installed for jono" $?
[ "$(hostname)" = "jonos-beatbox" ];                                       expect "hostname set to jonos-beatbox" $?
[ -f /var/lib/jonos-beatbox/original-hostname ];                           expect "original hostname recorded" $?
grep -q "jonos-beatbox" /etc/hosts;                                        expect "/etc/hosts updated" $?
mode=$(stat -c '%a' /opt/jonos-beatbox/index.html); [ "$mode" = "644" ];   expect "app file mode is 644 (got $mode)" $?
mode=$(stat -c '%a' /opt/jonos-beatbox/launch.py); [ "$mode" = "755" ];    expect "launcher mode is 755 (got $mode)" $?

# --- 2. reinstall (idempotency) ---------------------------------------------
section "2. REINSTALL (idempotency)"
saved_host=$(sudo cat /var/lib/jonos-beatbox/original-hostname)
out=$(bash setup-linux.sh --wallpaper assets/Jonos-BeatBox-Wallpaper.png 2>&1); code=$?
[ "$code" -eq 0 ]; expect "reinstall exits 0 (got $code)" $?
[ "$(sudo cat /var/lib/jonos-beatbox/original-hostname)" = "$saved_host" ]; expect "reinstall does not overwrite the saved original hostname" $?
[ -f /opt/jonos-beatbox/index.html ];                                     expect "app still present after reinstall" $?
n=$(grep -c "jonos-beatbox" /etc/hosts); [ "$n" -eq 1 ];                  expect "no duplicate /etc/hosts entry after reinstall (found $n)" $?
[ "$(hostname)" = "jonos-beatbox" ];                                      expect "hostname still correct after reinstall" $?

# --- 3. offline update -------------------------------------------------------
section "3. OFFLINE UPDATE"
mkdir -p /tmp/vmtest && bash tools/make-offline-bundle.sh /tmp/vmtest >/dev/null 2>&1
bundle=$(ls /tmp/vmtest/*.tar.gz 2>/dev/null | head -1)
[ -n "$bundle" ] && [ -f "$bundle" ]; expect "offline bundle built" $?
out=$(bash update-offline.sh --bundle "$bundle" --yes 2>&1); code=$?
[ "$code" -eq 0 ]; expect "update exits 0 (got $code)" $?
n=$(ls -1d /var/lib/jonos-beatbox/backups/*/ 2>/dev/null | wc -l | tr -d ' '); [ "$n" -ge 1 ]
expect "update created a backup ($n found)" $?
[ -f /var/lib/jonos-beatbox/version ]; expect "version recorded" $?
[ -f /opt/jonos-beatbox/index.html ];  expect "app present after update" $?

# --- 4. rollback -------------------------------------------------------------
section "4. ROLLBACK"
out=$(bash update-offline.sh --rollback --yes 2>&1); code=$?
[ "$code" -eq 0 ]; expect "rollback exits 0 (got $code)" $?
[ -f /opt/jonos-beatbox/index.html ]; expect "app present after rollback" $?
[ -f /opt/jonos-beatbox/launch.py ];  expect "launcher present after rollback" $?

# --- 5. uninstall ------------------------------------------------------------
section "5. UNINSTALL"
out=$(bash uninstall-linux.sh --dry-run 2>&1); code=$?
[ "$code" -eq 0 ]; expect "uninstall dry run exits 0 (got $code)" $?
[ -f /opt/jonos-beatbox/index.html ]; expect "dry run removed nothing" $?
out=$(bash uninstall-linux.sh 2>&1); code=$?
[ "$code" -eq 0 ]; expect "uninstall exits 0 (got $code)" $?
[ ! -e /opt/jonos-beatbox ];                                     expect "app directory removed" $?
[ ! -e /usr/local/share/applications/jonos-beatbox.desktop ];     expect "menu entry removed" $?
sudo test ! -e "$jono_home/.config/autostart/jonos-beatbox.desktop";    expect "autostart removed" $?
sudo test -d "$jono_home";                                             expect "jono's home retained (user data kept)" $?
id jono >/dev/null 2>&1;                                          expect "jono's account retained by default" $?
[ "$(hostname)" = "$ORIGINAL_HOST" ];                             expect "hostname restored to '$ORIGINAL_HOST' (got '$(hostname)')" $?
grep -q "jonos-beatbox" /etc/hosts && rc=0 || rc=1; [ "$rc" -ne 0 ]; expect "/etc/hosts restored (no jonos-beatbox entry)" $?

section "RESULT"
echo "passed: $pass   failed: $fail"
[ "$fail" -eq 0 ]
