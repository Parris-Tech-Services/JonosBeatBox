#!/usr/bin/env bash
# Offline update and rollback for Jono's BeatBox.
#
#   bash update-offline.sh --bundle FILE_OR_URL          # update to that bundle
#   bash update-offline.sh --bundle FILE_OR_URL --dry-run # show what would happen
#   bash update-offline.sh --list                        # show available backups
#   bash update-offline.sh --rollback                    # restore the most recent backup
#   bash update-offline.sh --rollback --to <timestamp>   # restore a specific backup
#
# Run as your administrator account, without sudo; it asks for sudo itself.
#
# Every update first copies the current application to a timestamped backup
# under /var/lib/jonos-beatbox/backups, so any update can be reversed with
# --rollback. Bundles are verified against their SHA256SUMS before anything is
# changed. Nothing here partitions, formats or writes a block device.
set -euo pipefail

ROOT=${BEATBOX_ROOT:-/opt/jonos-beatbox}
STATE=${BEATBOX_STATE:-/var/lib/jonos-beatbox}
BACKUPS="$STATE/backups"
BUNDLE=""
DRY=0
ASSUME_YES=0
ACTION=update
TO=""

while (($#)); do
  case "$1" in
    --bundle) [[ $# -ge 2 && -n "${2:-}" ]] || { echo "--bundle needs a path or URL" >&2; exit 2; }; BUNDLE="$2"; shift 2 ;;
    --dry-run) DRY=1; shift ;;
    --yes|-y) ASSUME_YES=1; shift ;;
    --list) ACTION=list; shift ;;
    --rollback) ACTION=rollback; shift ;;
    --to) [[ $# -ge 2 && -n "${2:-}" ]] || { echo "--to needs a backup timestamp" >&2; exit 2; }; TO="$2"; shift 2 ;;
    -h|--help) sed -n '2,17p' "$0"; exit 0 ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done

say() { printf '%s\n' "$*"; }
die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

if [ "${BEATBOX_TESTING:-0}" = "1" ]; then SUDO=""; else SUDO="sudo"; fi
run() { if ((DRY)); then printf '  would run: %s\n' "$*"; else "$@"; fi; }

if [ "${BEATBOX_TESTING:-0}" != "1" ]; then
  [ "$(id -u)" -ne 0 ] || die "Run as the Mint administrator, without sudo."
  command -v sudo >/dev/null || die "sudo not found."
  sudo -v
fi

stamp() { date -u +%Y%m%dT%H%M%SZ; }

list_backups() {
  if [ -d "$BACKUPS" ] && [ -n "$(ls -A "$BACKUPS" 2>/dev/null)" ]; then
    say "Backups in $BACKUPS:"
    for b in "$BACKUPS"/*; do [ -d "$b" ] && say "  $(basename "$b")"; done
  else
    say "No backups yet in $BACKUPS."
  fi
}

case "$ACTION" in
  list) list_backups; exit 0 ;;

  rollback)
    [ -d "$BACKUPS" ] && [ -n "$(ls -A "$BACKUPS" 2>/dev/null)" ] || die "No backups to roll back to ($BACKUPS is empty)."
    if [ -n "$TO" ]; then
      SRC="$BACKUPS/$TO"
      [ -d "$SRC" ] || die "No backup named '$TO'. Use --list to see them."
    else
      SRC=$(ls -1d "$BACKUPS"/*/ 2>/dev/null | sort | tail -1)
      SRC=${SRC%/}
      [ -n "$SRC" ] && [ -d "$SRC" ] || die "No backups found."
    fi
    say "Rolling back to $(basename "$SRC")"
    say "  current application is preserved as a new backup first"
    run $SUDO mkdir -p "$BACKUPS"
    if [ -d "$ROOT" ]; then run $SUDO cp -a "$ROOT" "$BACKUPS/$(stamp)-pre-rollback"; fi
    run $SUDO rm -rf "$ROOT"
    run $SUDO cp -a "$SRC" "$ROOT"
    ((DRY)) && say "Dry run complete; nothing changed." || say "Rollback complete: $ROOT now matches $(basename "$SRC")."
    exit 0
    ;;
esac

# --- update ------------------------------------------------------------------
[ -n "$BUNDLE" ] || die "Nothing to update to. Use --bundle FILE_OR_URL, or --list / --rollback."

WORK=$(mktemp -d); trap 'rm -rf -- "$WORK"' EXIT
case "$BUNDLE" in
  http://*|https://*)
    say "Fetching bundle"
    if command -v curl >/dev/null; then curl -fL --progress-bar "$BUNDLE" -o "$WORK/b.tar.gz" || die "Download failed."
    elif command -v wget >/dev/null; then wget -q -O "$WORK/b.tar.gz" "$BUNDLE" || die "Download failed."
    else die "Neither curl nor wget is available."; fi ;;
  *) [ -f "$BUNDLE" ] || die "Bundle not found: $BUNDLE"; cp -- "$BUNDLE" "$WORK/b.tar.gz" ;;
esac
mkdir -p "$WORK/x"
tar -xzf "$WORK/b.tar.gz" -C "$WORK/x" 2>/dev/null || die "Bundle is not a valid .tar.gz."
if [ -f "$WORK/x/bundle/index.html" ]; then SRC="$WORK/x/bundle"
elif [ -f "$WORK/x/index.html" ]; then SRC="$WORK/x"
else SRC=$(dirname "$(find "$WORK/x" -maxdepth 3 -name index.html -print -quit)"); fi
[ -f "$SRC/index.html" ] || die "Bundle does not contain index.html."
[ -f "$SRC/setup-linux.sh" ] || die "Bundle is incomplete (no setup-linux.sh)."

say "Verifying bundle integrity"
if [ -f "$SRC/install-offline.sh" ]; then
  ( cd "$SRC" && bash install-offline.sh --verify-only ) || die "Bundle failed verification; nothing was changed."
else
  say "  (no install-offline.sh in bundle; skipping checksum verification)" >&2
fi

VERSION=$(basename "$BUNDLE" | sed -n 's/.*offline-\([0-9a-f]*\)\.tar\.gz/\1/p'); VERSION=${VERSION:-unknown}
say ""
say "Update plan"
say "  from : $ROOT"
say "  to   : bundle $VERSION  ($SRC)"
say "  backup: $BACKUPS/$(stamp)"
((DRY)) && say "  DRY RUN: nothing will be changed"

if [ "$ASSUME_YES" -ne 1 ] && [ "${BEATBOX_TESTING:-0}" != "1" ]; then
  [ -r /dev/tty ] || die "No terminal for confirmation; use --yes."
  read -r -p "Apply this update? [y/N] " reply < /dev/tty
  case "$reply" in [yY]*) ;; *) die "Cancelled. Nothing was changed." ;; esac
fi

say ""
say "1. Backing up the current application"
run $SUDO mkdir -p "$BACKUPS"
if [ -d "$ROOT" ]; then
  BK="$BACKUPS/$(stamp)"
  n=1
  while [ -e "$BK" ]; do BK="$BACKUPS/$(stamp)-$n"; n=$((n+1)); done
  run $SUDO cp -a "$ROOT" "$BK"
  say "   saved $BK"
else
  say "   no existing application to back up (fresh install)"
fi

say "2. Installing the new version"
if ((DRY)); then
  say "   would run: bash setup-linux.sh --wallpaper assets/Jonos-BeatBox-Wallpaper.png  (in $SRC)"
else
  ( cd "$SRC" && bash setup-linux.sh --wallpaper assets/Jonos-BeatBox-Wallpaper.png ) \
    || die "Installer failed. Previous version is still in $BACKUPS — roll back with: bash update-offline.sh --rollback"
fi

say "3. Recording the version"
run $SUDO mkdir -p "$STATE"
printf '%s\n' "$VERSION" | { if ((DRY)); then cat >/dev/null; else $SUDO tee "$STATE/version" >/dev/null; fi; }

say ""
if ((DRY)); then
  say "Dry run complete. Nothing was changed."
else
  say "Update complete. Version $VERSION installed."
  say "If anything is wrong: bash update-offline.sh --rollback"
fi
