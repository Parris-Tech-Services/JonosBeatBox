#!/usr/bin/env bash
# Offline installer for Jono's BeatBox — works with no internet connection.
#
#   bash install-offline.sh                      # from inside an unpacked bundle
#   bash install-offline.sh --bundle FILE.tar.gz  # unpack that archive and install
#   bash install-offline.sh --bundle URL          # fetch over LAN, then install
#   bash install-offline.sh --verify-only         # verify everything, install nothing
#
# Options: --no-autologin (default is auto-login), --yes (skip confirmation).
#
# Safety: this script verifies every file against the bundle's SHA256SUMS,
# refuses to continue on any mismatch, and never partitions, formats or writes
# a block device. It delegates the actual installation to setup-linux.sh.
set -euo pipefail

BUNDLE=""
VERIFY_ONLY=0
AUTOLOGIN=1
ASSUME_YES=0
SRC_DIR=$(cd -- "$(dirname -- "$0")" && pwd)

while (($#)); do
  case "$1" in
    --bundle) [[ $# -ge 2 && -n "${2:-}" ]] || { echo "--bundle needs a path or URL" >&2; exit 2; }; BUNDLE="$2"; shift 2 ;;
    --verify-only) VERIFY_ONLY=1; shift ;;
    --autologin) AUTOLOGIN=1; shift ;;
    --no-autologin|--manual-login) AUTOLOGIN=0; shift ;;
    --yes|-y) ASSUME_YES=1; shift ;;
    -h|--help) sed -n '2,15p' "$0"; exit 0 ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done

say() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

WORK=""
# An EXIT trap inherits this function's return status, so it must always
# return 0 -- otherwise a successful run that skips the temp dir would exit 1.
cleanup() {
  if [ -n "$WORK" ] && [ -d "$WORK" ]; then rm -rf -- "$WORK"; fi
  return 0
}
trap cleanup EXIT

# --- locate the bundle -------------------------------------------------------
if [ -n "$BUNDLE" ]; then
  WORK=$(mktemp -d)
  case "$BUNDLE" in
    http://*|https://*)
      say "Fetching bundle from $BUNDLE"
      if command -v curl >/dev/null 2>&1; then curl -fL --progress-bar "$BUNDLE" -o "$WORK/b.tar.gz"
      elif command -v wget >/dev/null 2>&1; then wget -q -O "$WORK/b.tar.gz" "$BUNDLE"
      else die "Neither curl nor wget is available to fetch the bundle."; fi || die "Download failed."
      ;;
    *)
      [ -f "$BUNDLE" ] || die "Bundle not found: $BUNDLE"
      cp -- "$BUNDLE" "$WORK/b.tar.gz"
      ;;
  esac
  [ -s "$WORK/b.tar.gz" ] || die "Bundle is empty."
  say "Unpacking"
  mkdir -p "$WORK/x"
  tar -xzf "$WORK/b.tar.gz" -C "$WORK/x" 2>/dev/null || die "Bundle is not a valid .tar.gz."
  if [ -f "$WORK/x/bundle/index.html" ]; then SRC_DIR="$WORK/x/bundle"
  elif [ -f "$WORK/x/index.html" ]; then SRC_DIR="$WORK/x"
  else SRC_DIR=$(dirname "$(find "$WORK/x" -maxdepth 3 -name index.html -print -quit)"); [ -n "$SRC_DIR" ] && [ -f "$SRC_DIR/index.html" ] || die "Bundle does not contain index.html."; fi
fi

[ -f "$SRC_DIR/index.html" ]     || die "This does not look like a BeatBox bundle (no index.html in $SRC_DIR)."
[ -f "$SRC_DIR/setup-linux.sh" ] || die "Bundle is incomplete: setup-linux.sh missing."

# --- verify integrity --------------------------------------------------------
if [ -f "$SRC_DIR/SHA256SUMS" ]; then
  say "Verifying $(wc -l < "$SRC_DIR/SHA256SUMS" | tr -d ' ') files against SHA256SUMS"
  if command -v sha256sum >/dev/null 2>&1; then CHECK=(sha256sum -c --quiet); else CHECK=(shasum -a 256 -c); fi
  if ! ( cd "$SRC_DIR" && "${CHECK[@]}" SHA256SUMS >/tmp/beatbox-sums.log 2>&1 ); then
    echo "--- failing entries ---" >&2
    grep -v ': OK$' /tmp/beatbox-sums.log | head -20 >&2 || true
    die "Bundle integrity check FAILED. Do not install from this copy; rebuild it on the source machine."
  fi
  echo "    all files match"
else
  echo "    NOTE: no SHA256SUMS in this bundle; skipping integrity check." >&2
fi

# --- preflight ---------------------------------------------------------------
if [ -f "$SRC_DIR/verify-linux.sh" ]; then
  say "Running preflight (changes nothing)"
  ( cd "$SRC_DIR" && bash verify-linux.sh ) || die "Preflight failed; nothing was installed."
fi

if [ "$VERIFY_ONLY" -eq 1 ]; then
  say "Verification only — everything checked, nothing installed."
  exit 0
fi

# --- environment checks ------------------------------------------------------
if [ "${BEATBOX_TESTING:-0}" != "1" ]; then
  [ "$(uname -s)" = "Linux" ] || die "This must run on Linux Mint, not $(uname -s)."
  [ "$(id -u)" -ne 0 ] || die "Run as your administrator account, without sudo."
  grep -qx 'ID=linuxmint' /etc/os-release 2>/dev/null || die "Linux Mint is required."
fi

# --- install -----------------------------------------------------------------
say "Ready to install from $SRC_DIR"
cat <<EOF
    App            : /opt/jonos-beatbox      (sudo prompt follows)
    Jono's account : created if missing      (password prompt follows)
    Auto-login     : $([ "$AUTOLOGIN" -eq 1 ] && echo on || echo off)
    Wallpaper      : assets/Jonos-BeatBox-Wallpaper.png
    Internet       : not required
EOF

if [ "$ASSUME_YES" -ne 1 ] && [ "${BEATBOX_TESTING:-0}" != "1" ]; then
  [ -r /dev/tty ] || die "No terminal for the confirmation prompt; re-run with --yes."
  read -r -p "Continue? [y/N] " reply < /dev/tty
  case "$reply" in [yY]*) ;; *) die "Cancelled. Nothing was installed." ;; esac
fi

ARGS=(--wallpaper assets/Jonos-BeatBox-Wallpaper.png)
[ "$AUTOLOGIN" -eq 1 ] && ARGS+=(--autologin)
( cd "$SRC_DIR" && bash setup-linux.sh "${ARGS[@]}" )

say "Done"
printf '  Log out and back in as Jono%s\n' "$([ "$AUTOLOGIN" -eq 1 ] && echo ', or reboot')"
printf '  In BeatBox, press "Start microphone" once and allow access.\n'
