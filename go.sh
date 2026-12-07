#!/usr/bin/env bash
# Jono's BeatBox — one-command setup for Linux Mint Xfce (Lenovo C260 edition).
#
# Run this as your normal administrator account, NOT as root and NOT with sudo:
#
#   bash <(curl -fsSL https://raw.githubusercontent.com/Parris-Tech-Services/JonosBeatBox/main/go.sh)
#
# Options:
#   --verify-only    download and run every check, install nothing
#   --no-autologin   do not enable automatic login for Jono
#   --yes, -y        skip the confirmation prompt
#
# It pins the download to a specific commit, verifies the archive, runs the
# read-only disk identification (master backlog task 1), runs the installer
# preflight, then installs. Nothing is written outside your home directory
# until you confirm.
set -euo pipefail

REPO="Parris-Tech-Services/JonosBeatBox"
DEST="$HOME/JonosBeatBox"
AUTOLOGIN=1; VERIFY_ONLY=0; ASSUME_YES=0

for arg in "$@"; do
  case "$arg" in
    --no-autologin) AUTOLOGIN=0 ;;
    --verify-only)  VERIFY_ONLY=1 ;;
    --yes|-y)       ASSUME_YES=1 ;;
    -h|--help)      echo "Usage: bash go.sh [--verify-only] [--no-autologin] [--yes]"; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

say() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

# --- preconditions -----------------------------------------------------------
[ "$(uname -s)" = "Linux" ] || die "This script is for Linux Mint, not $(uname -s)."
[ "$(id -u)" -ne 0 ] || die "Run as your administrator account, without sudo — the script asks for sudo itself."
command -v curl >/dev/null     || die "curl is missing: sudo apt install curl"
command -v python3 >/dev/null  || die "python3 is missing: sudo apt install python3"

# --- fetch a pinned copy -----------------------------------------------------
say "Resolving the current release"
SHA=$(curl -fsSL "https://api.github.com/repos/$REPO/commits/main" \
        | python3 -c 'import json,sys; print(json.load(sys.stdin)["sha"])') \
  || die "Could not reach GitHub. Check this machine's network connection."
echo "    commit: $SHA"

TARBALL=$(mktemp --suffix=.tar.gz)
trap 'rm -f -- "$TARBALL"' EXIT

say "Downloading Jono's BeatBox"
curl -fL --progress-bar -o "$TARBALL" "https://github.com/$REPO/archive/$SHA.tar.gz" \
  || die "Download failed."
[ -s "$TARBALL" ] || die "Downloaded archive is empty."
echo "    sha256: $(sha256sum "$TARBALL" | cut -d' ' -f1)"

say "Unpacking into $DEST"
if [ -d "$DEST" ]; then
  backup="$DEST.bak.$(date +%Y%m%d%H%M%S)"
  mv -- "$DEST" "$backup" && echo "    previous copy kept at $backup"
fi
mkdir -p "$DEST"
tar -xzf "$TARBALL" -C "$DEST" --strip-components=1 || die "Could not unpack the archive."
[ -f "$DEST/index.html" ] || die "The unpacked archive is incomplete."
cd "$DEST"

# --- checks (all read-only) --------------------------------------------------
say "Identifying the disks (read-only, changes nothing)"
bash tools/identify-disks.sh \
  || echo "    NOTE: see the output above — the disk set-up needs attention."

say "Testing the disk identification tool"
bash tests/test-identify-disks.sh | tail -2

say "Running the installer preflight (changes nothing)"
bash verify-linux.sh || die "Preflight failed, so nothing was installed."

if [ "$VERIFY_ONLY" -eq 1 ]; then
  say "Verification only — stopping. Nothing was installed."
  exit 0
fi

# --- install -----------------------------------------------------------------
say "Ready to install"
cat <<EOF
    App           : /opt/jonos-beatbox          (sudo prompt below)
    Jono's account: created if missing          (password prompt below)
    Autologin     : $([ "$AUTOLOGIN" -eq 1 ] && echo "on  (boots straight into BeatBox)" || echo "off")
    Wallpaper     : assets/Jonos-BeatBox-Wallpaper.png
EOF

if [ "$ASSUME_YES" -ne 1 ]; then
  [ -r /dev/tty ] || die "No terminal for the confirmation prompt. Re-run with --yes if you are sure."
  read -r -p "Continue? [y/N] " reply < /dev/tty
  case "$reply" in [yY]*) ;; *) die "Cancelled. Nothing was installed." ;; esac
fi

ARGS=(--wallpaper assets/Jonos-BeatBox-Wallpaper.png)
[ "$AUTOLOGIN" -eq 1 ] && ARGS+=(--autologin)
bash setup-linux.sh "${ARGS[@]}"

say "Done"
printf '  Log out and back in as Jono%s\n' "$([ "$AUTOLOGIN" -eq 1 ] && echo ', or just reboot')"
printf '  In BeatBox, press "Start microphone" once and allow access to 127.0.0.1.\n'
printf '  Alt+F4 leaves BeatBox; log out to return to your administrator account.\n'
printf '  Re-run this script any time to update — it keeps the previous copy as a backup.\n'
