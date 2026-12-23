#!/usr/bin/env bash
# Prepare the ISO on a Linux Mint ThinkPad; never write or format a device.
set -euo pipefail
[[ $(id -u) != 0 ]] || { echo 'Run from your ordinary Mint account, without sudo.' >&2; exit 1; }
[[ $(uname -m) == x86_64 ]] || { echo '64-bit Linux required.' >&2; exit 1; }
for c in curl git gpg xorriso python3 sha256sum; do
  if ! command -v "$c" >/dev/null; then
    echo 'Installing required build tools via Mint APT (sudo password may be requested).'
    sudo apt-get update
    sudo apt-get install -y curl git gnupg xorriso python3 coreutils
    break
  fi
done
OUT="$HOME/Downloads/JonosBeatBox-USB"
mkdir -p "$OUT"
BASE=linuxmint-22.3-xfce-64bit.iso
EXPECTED=45a835b5dddaf40e84d776549e0b19b3fbd49673b6cc6434ebddbfcd217df776
STOCK="$OUT/$BASE"
if [[ $# -gt 1 ]]; then echo 'Usage: bash prepare-jonos-beatbox-usb.sh [existing Mint ISO]'; exit 2; fi
if [[ $# == 1 ]]; then STOCK=$(realpath "$1"); elif [[ -f "$HOME/Downloads/$BASE" ]]; then STOCK="$HOME/Downloads/$BASE"; fi
if [[ ! -f "$STOCK" ]]; then
  [[ $# == 0 ]] || { echo 'Specified ISO is missing.' >&2; exit 1; }
  echo 'Downloading the official Mint ISO (resumable).'
  curl --fail --location --retry 3 --connect-timeout 30 --continue-at - --output "$STOCK.part" "https://pub.linuxmint.io/stable/22.3/$BASE"
  [[ $(sha256sum "$STOCK.part" | cut -d' ' -f1) == "$EXPECTED" ]] || { echo 'ISO checksum mismatch; partial download retained for inspection.' >&2; exit 1; }
  mv -- "$STOCK.part" "$STOCK"
fi
[[ $(sha256sum "$STOCK" | cut -d' ' -f1) == "$EXPECTED" ]] || { echo 'Existing Mint ISO checksum mismatch.' >&2; exit 1; }
BUILD="$OUT/build-asus-iso.sh"
curl --fail --location --retry 3 --output "$BUILD.tmp" 'https://raw.githubusercontent.com/Parris-Tech-Services/JonosBeatBox/1a39db4231b6075d0698e05c9852f6390559de06/tools/build-asus-iso.sh'
[[ $(git hash-object "$BUILD.tmp") == 5b0838bc831ca7532ca4b59a605536918617942e ]] || { echo 'Builder source identity mismatch.' >&2; exit 1; }
mv -- "$BUILD.tmp" "$BUILD"
bash -n "$BUILD"
ISO="$OUT/JonosBeatBox-ASUS-X556U-Mint22.3-s36-CANDIDATE.iso"
if [[ ! -f "$ISO" ]]; then bash "$BUILD" "$OUT" "$STOCK"; fi
(cd "$OUT" && sha256sum -c "$(basename "$ISO").sha256")
printf '\nCandidate ISO: %s\n' "$ISO"
echo 'No USB or internal drive has been written. Boot testing is still required.'
echo 'In Mint, right-click the candidate ISO and select Make Bootable USB Stick, then check the USB model and capacity before writing.'
