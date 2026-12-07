#!/usr/bin/env bash
# Build a self-contained OFFLINE installation bundle for Jono's BeatBox.
#
#   bash tools/make-offline-bundle.sh [OUTPUT_DIR]
#
# Produces <output>/jonos-beatbox-offline-<sha>.tar.gz containing the whole
# repository (minus .git), a SHA256SUMS manifest covering every file, and an
# offline README. Use this when the target machine has no internet — which is
# the case for the Lenovo C260.
#
# This script only reads the repository and writes one archive in a directory.
# It never opens, partitions or writes a block device.
set -euo pipefail

REPO_DIR=$(cd -- "$(dirname -- "$0")/.." && pwd)
OUT_DIR=${1:-$REPO_DIR/dist}
mkdir -p "$OUT_DIR"
OUT_DIR=$(cd -- "$OUT_DIR" && pwd)

if command -v sha256sum >/dev/null 2>&1; then
  sum() { sha256sum "$@"; }
else
  sum() { shasum -a 256 "$@"; }
fi

SHA=$(git -C "$REPO_DIR" rev-parse --short HEAD 2>/dev/null || echo nogit)
STAGE=$(mktemp -d)
trap 'rm -rf -- "$STAGE"' EXIT
BUNDLE="$STAGE/bundle"
mkdir -p "$BUNDLE"

# Copy the working tree, excluding version control and previous builds.
( cd "$REPO_DIR" && tar -cf - \
    --exclude=./.git --exclude=./dist --exclude='*.bak' . ) \
  | ( cd "$BUNDLE" && tar -xf - )

[ -f "$BUNDLE/index.html" ]      || { echo "ERROR: index.html missing from bundle" >&2; exit 1; }
[ -f "$BUNDLE/setup-linux.sh" ]  || { echo "ERROR: setup-linux.sh missing from bundle" >&2; exit 1; }

cat > "$BUNDLE/README-OFFLINE.txt" <<'TXT'
Jono's BeatBox — offline installation bundle
============================================

This bundle installs without any internet connection.

  1. Unpack it if you have not already:
         tar -xzf jonos-beatbox-offline-*.tar.gz

  2. From the unpacked "bundle" directory, on Linux Mint, as your administrator:
         bash install-offline.sh

  3. To check everything without installing anything:
         bash install-offline.sh --verify-only

What it does: verifies every file against SHA256SUMS, runs the installer
preflight, then installs the app to /opt/jonos-beatbox, creates Jono's
non-administrator account if needed, and configures the desktop, autostart
and optional auto-login.

It never partitions, formats or writes a block device.

Keep this bundle: it is also the repair path if the BeatBox install is damaged.
TXT

# Manifest of every file, so the receiving machine can prove the bundle is intact.
( cd "$BUNDLE" && find . -type f ! -name SHA256SUMS -print | sort | while IFS= read -r f; do sum "$f"; done ) > "$BUNDLE/SHA256SUMS"

OUT="$OUT_DIR/jonos-beatbox-offline-$SHA.tar.gz"
( cd "$STAGE" && tar -czf "$OUT" bundle )

echo "bundle : $OUT"
echo "files  : $(wc -l < "$BUNDLE/SHA256SUMS" | tr -d ' ')"
echo "size   : $(wc -c < "$OUT" | tr -d ' ') bytes"
echo -n "sha256 : "; sum "$OUT" | awk '{print $1}'
echo
echo "Install on the target with:  tar -xzf $(basename "$OUT") && bash bundle/install-offline.sh"
