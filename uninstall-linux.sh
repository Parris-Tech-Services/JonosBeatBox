#!/usr/bin/env bash
# Uninstall / rollback for Jono's BeatBox on Linux Mint.
#
#   bash uninstall-linux.sh --dry-run        # show exactly what would be removed
#   bash uninstall-linux.sh                  # remove the app, autostart and hostname
#   bash uninstall-linux.sh --remove-account # also delete Jono's account and home
#
# Run as your administrator account, without sudo; it asks for sudo itself.
#
# What it reverses (see setup-linux.sh, the source of truth for these paths):
#   /opt/jonos-beatbox                          the application
#   /usr/local/share/applications/jonos-beatbox.desktop
#   /home/jono/.config/autostart/jonos-beatbox.desktop   (or the account's real home)
#   /home/jono/Desktop/jonos-beatbox.desktop             (or the account's real home)
#   /etc/lightdm/lightdm.conf.d/90-jonos-beatbox.conf
#   hostname (restored from /var/lib/jonos-beatbox/original-hostname)
#   /etc/hosts  (restored from /var/lib/jonos-beatbox/original-hosts)
#
# It retains Jono's home directory and account unless --remove-account is given,
# and it never partitions, formats or writes a block device.
set -euo pipefail

ROOT=/opt/jonos-beatbox
STATE=/var/lib/jonos-beatbox
AUTOLOGIN=/etc/lightdm/lightdm.conf.d/90-jonos-beatbox.conf
TARGET=jono
DRY=0
REMOVE_ACCOUNT=0
KEEP_HOSTNAME=0

while (($#)); do
  case "$1" in
    --dry-run) DRY=1; shift ;;
    --remove-account) REMOVE_ACCOUNT=1; shift ;;
    --keep-hostname) KEEP_HOSTNAME=1; shift ;;
    -h|--help) sed -n '2,22p' "$0"; exit 0 ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done

say() { printf '%s\n' "$*"; }
# A path may sit inside another user's home (mode 0750), which the invoking
# administrator cannot traverse -- so existence must be tested with privilege.
exists() {
  if [ "${BEATBOX_TESTING:-0}" = "1" ]; then [ -e "$1" ]; else sudo -n test -e "$1" 2>/dev/null; fi
}
run() {
  if ((DRY)); then printf '  would run: %s\n' "$*"
  else "$@"; fi
}

if [ "${BEATBOX_TESTING:-0}" != "1" ]; then
  [ "$(id -u)" -ne 0 ] || { echo "Run as the Mint administrator, without sudo." >&2; exit 1; }
  command -v sudo >/dev/null || { echo "sudo not found." >&2; exit 1; }
  sudo -v
fi

((DRY)) && say "DRY RUN — nothing will be changed."

if ((DRY)); then
  say ""
  say "Plan — would remove (whether or not it currently exists):"
  say "  $ROOT"
  say "  /usr/local/share/applications/jonos-beatbox.desktop"
  say "  /home/jono/.config/autostart/jonos-beatbox.desktop"
  say "  /home/jono/Desktop/jonos-beatbox.desktop"
  say "  $AUTOLOGIN"
  say "would restore: hostname and /etc/hosts from $STATE (unless --keep-hostname)"
  say "would keep:    the $TARGET account and home directory (unless --remove-account)"
fi

say ""
say "1. Application and launchers"
if exists "$ROOT"; then run sudo rm -rf -- "$ROOT"; say "   removed $ROOT"
else say "   $ROOT already absent"; fi
for f in /usr/local/share/applications/jonos-beatbox.desktop; do
  if [ -e "$f" ]; then run sudo rm -f -- "$f"; say "   removed $f"; else say "   $f already absent"; fi
done

HOME_DIR=$(getent passwd "$TARGET" 2>/dev/null | cut -d: -f6 || true)
if [ -n "${HOME_DIR:-}" ] && [ -d "$HOME_DIR" ]; then
  for f in "$HOME_DIR/.config/autostart/jonos-beatbox.desktop" "$HOME_DIR/Desktop/jonos-beatbox.desktop"; do
    if exists "$f"; then run sudo rm -f -- "$f"; say "   removed $f"; else say "   $f already absent"; fi
  done
else
  say "   account '$TARGET' not present; nothing to clean in its home"
fi

say ""
say "2. Auto-login"
if exists "$AUTOLOGIN"; then run sudo rm -f -- "$AUTOLOGIN"; say "   removed $AUTOLOGIN"
else say "   $AUTOLOGIN already absent"; fi

say ""
say "3. Hostname"
if ((KEEP_HOSTNAME)); then
  say "   keeping the current hostname (--keep-hostname)"
elif [ -r "$STATE/original-hostname" ]; then
  ORIG=$(sudo cat "$STATE/original-hostname" 2>/dev/null || true)
  if [ -n "${ORIG:-}" ]; then
    run sudo hostnamectl set-hostname -- "$ORIG"
    say "   restored hostname to '$ORIG'"
  else
    say "   original hostname file is empty; leaving hostname unchanged"
  fi
else
  say "   no recorded original hostname; leaving hostname as-is"
fi
if [ "$(hostnamectl --static 2>/dev/null || echo '')" = "jonos-beatbox" ] && ! ((KEEP_HOSTNAME)); then
  say "   NOTE: hostname is still 'jonos-beatbox'."
  say "         Set it by hand with: sudo hostnamectl set-hostname <name>"
fi

say ""
say "4. /etc/hosts"
if [ -r "$STATE/original-hosts" ] && ! ((KEEP_HOSTNAME)); then
  run sudo cp -a -- "$STATE/original-hosts" /etc/hosts
  say "   restored /etc/hosts from the backup taken at install time"
else
  say "   /etc/hosts left unchanged"
fi

say ""
say "5. Jono's account and data"
if [ "$REMOVE_ACCOUNT" -eq 1 ]; then
  if id "$TARGET" >/dev/null 2>&1; then
    say "   WARNING: this deletes the account AND $TARGET's home directory, including settings."
    run sudo deluser --remove-home "$TARGET"
    say "   deleted account '$TARGET'"
  else
    say "   account '$TARGET' already absent"
  fi
else
  say "   account '$TARGET' and its home directory are KEPT (use --remove-account to delete)."
fi

say ""
say "6. Desktop appearance"
say "   The wallpaper, theme and compositor settings were applied at each login by the"
say "   autostart script that has now been removed. They remain as last set. To restore"
say "   the previous look, choose it in Settings > Desktop, Appearance and Window Manager."

say ""
if ((DRY)); then
  say "Dry run complete. Nothing was changed. Re-run without --dry-run to apply."
else
  say "Uninstall complete. Reboot (or log out and back in) so auto-login and hostname changes take effect."
fi

# State directory is kept deliberately: it holds the original hostname and hosts
# backups needed if this script is ever re-run after a partial uninstall.
if [ -d "$STATE" ] && ! ((DRY)); then
  say "Kept $STATE (holds the original hostname and /etc/hosts backups)."
fi
