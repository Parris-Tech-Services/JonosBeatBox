#!/usr/bin/env bash
# Build a Mint-based installer ISO with an offline BeatBox payload.
# Does not write USB/block devices or modify installed systems.
# Usage: bash tools/build-asus-iso.sh [output-directory] [existing-Mint-ISO]
set -euo pipefail
[[ $(id -u) != 0 ]] || { echo "Run without sudo." >&2; exit 1; }
for c in curl gpg git xorriso python3 sha256sum tar awk; do
  command -v "$c" >/dev/null || { echo "Missing $c. Install dependencies first." >&2; exit 1; }
done
OUT=$(realpath -m "${1:-./beatbox-iso}")
mkdir -p "$OUT"
OUT=$(realpath "$OUT")
NAME=linuxmint-22.3-xfce-64bit.iso
BASE=https://pub.linuxmint.io/stable/22.3
FPR=27DEB15644C6B3CF3BD7D291300F846BA25BAE09
COMMIT=d60bf24f78c855b7016e46dac9518d31dc61d855
FINAL="$OUT/JonosBeatBox-ASUS-X556U-Mint22.3-s36-CANDIDATE.iso"
[[ ! -e "$FINAL" && ! -L "$FINAL" ]] || { echo "Output exists; refusing overwrite." >&2; exit 1; }
WORK=$(mktemp -d "$OUT/.build.XXXXXXXX")
trap 'rm -rf -- "$WORK"' EXIT
mkdir -m 700 "$WORK/gpg"
get() { curl --fail --location --retry 3 --connect-timeout 30 --proto '=https' -o "$2" "$1"; }
get "$BASE/sha256sum.txt" "$WORK/sha256sum.txt"
get "$BASE/sha256sum.txt.gpg" "$WORK/sha256sum.txt.gpg"
gpg --homedir "$WORK/gpg" --batch --keyserver hkps://keyserver.ubuntu.com --recv-keys "$FPR"
gpg --homedir "$WORK/gpg" --batch --with-colons --fingerprint "$FPR" | awk -F: -v f="$FPR" '$1=="fpr" && $10==f {ok=1} END {exit !ok}'
gpg --homedir "$WORK/gpg" --batch --verify "$WORK/sha256sum.txt.gpg" "$WORK/sha256sum.txt"
EXPECTED=$(awk -v f="$NAME" '$2==f || $2=="*"f {print $1}' "$WORK/sha256sum.txt")
[[ "$EXPECTED" =~ ^[a-fA-F0-9]{64}$ ]]
if [[ -n "${2:-}" ]]; then
  STOCK=$(realpath "$2")
  [[ -f "$STOCK" ]]
else
  STOCK="$WORK/$NAME"
  get "$BASE/$NAME" "$STOCK"
fi
ACTUAL=$(sha256sum "$STOCK" | awk '{print $1}')
[[ "${ACTUAL,,}" == "${EXPECTED,,}" ]] || { echo "Mint checksum mismatch." >&2; exit 1; }
echo "Verified signed Mint ISO: $ACTUAL"
git init -q "$WORK/source"
git -C "$WORK/source" remote add origin https://github.com/Parris-Tech-Services/JonosBeatBox.git
git -C "$WORK/source" fetch --depth=1 origin "$COMMIT"
git -C "$WORK/source" checkout --detach FETCH_HEAD
[[ "$(git -C "$WORK/source" rev-parse HEAD)" == "$COMMIT" ]]
(
  cd "$WORK/source"
  sha256sum -c <<'SUMS'
649ef7a5f74c2a36488b1bbe5654395130504143888c5361400f2a08cc5901ab  index.html
db0d43b8c6e8943dbf4c122dd15f630048832c4a4f10c848a74ea39d419d4162  drum-tutor.html
5bd1e269d9b895d05589eee36e84c754f47199b1e0dd43a5d04528bade40e0c6  beat-lab.html
SUMS
  bash verify-linux.sh
)
mkdir "$WORK/payload"
git -C "$WORK/source" archive --format=tar.gz --prefix=JonosBeatBox/ "$COMMIT" > "$WORK/payload/BeatBox-source.tar.gz"
(
  cd "$WORK/payload"
  sha256sum BeatBox-source.tar.gz > SHA256SUMS
  printf 'BeatBox stable sequence 36\nSource commit: %s\nSigned Mint ISO SHA256: %s\n' "$COMMIT" "$ACTUAL" > BUILD-INFO.txt
  cat > INSTALL-AFTER-MINT.sh <<'INSTALL'
#!/usr/bin/env bash
set -euo pipefail
[[ $(id -u) != 0 ]] || { echo "Run as the Mint administrator, without sudo."; exit 1; }
grep -qx 'ID=linuxmint' /etc/os-release || { echo "Linux Mint required."; exit 1; }
case "$(findmnt -n -o FSTYPE /)" in overlay|squashfs|tmpfs|aufs) echo "Boot installed Mint first, not live USB."; exit 1;; esac
HERE=$(cd -- "$(dirname -- "$0")" && pwd)
(cd "$HERE" && sha256sum -c SHA256SUMS)
DEST=$(mktemp -d "$HOME/BeatBox-install.XXXXXXXX")
tar -xzf "$HERE/BeatBox-source.tar.gz" -C "$DEST" --no-same-owner --no-same-permissions
cd "$DEST/JonosBeatBox"
bash verify-linux.sh
args=(--wallpaper assets/Jonos-BeatBox-Wallpaper.png)
if [[ "${1:-}" == "--autologin" ]]; then args+=(--autologin); elif [[ $# != 0 ]]; then echo "Only optional argument: --autologin"; exit 2; fi
bash setup-linux.sh "${args[@]}" --dry-run
read -r -p "Install BeatBox on this installed Mint system? [y/N] " answer
[[ "$answer" == y || "$answer" == Y ]] || exit 0
bash setup-linux.sh "${args[@]}"
INSTALL
  bash -n INSTALL-AFTER-MINT.sh
  cat > README.txt <<'README'
Jono's BeatBox ASUS X556U installer candidate
1. Back up Windows, ensure recovery access and check disk health first.
2. Boot Mint USB in the same firmware mode as Windows. Test display, Wi-Fi, sound and microphone.
3. Install Mint alongside Windows ONLY if the installer correctly identifies it and safe free space exists.
   If the alongside option is absent, stop. Do not choose Erase disk. Keep recovery media.
4. Boot installed Mint, log in as its separate administrator and reinsert the installer USB.
5. Open the beatbox folder on the USB in a terminal and run:
      bash INSTALL-AFTER-MINT.sh
   Optional --autologin starts Jono's standard account automatically on Linux boot.
6. Confirm Windows and Mint both boot, and test BeatBox offline.
This ISO bundles the stock Mint installer and offline source; BeatBox is installed AFTER Mint.
It is a candidate until actual BIOS/UEFI and physical Windows dual-boot acceptance.
No partitions, disks or boot configuration are changed by the BeatBox setup script.
README
)
xorriso -indev "$STOCK" -outdev "$WORK/candidate.iso" -map "$WORK/payload" /beatbox -boot_image any replay -commit -end
xorriso -indev "$WORK/candidate.iso" -report_el_torito plain -report_system_area plain > "$WORK/boot-report.txt" 2>&1
grep -E 'El Torito boot img.*BIOS' "$WORK/boot-report.txt"
grep -E 'El Torito boot img.*UEFI' "$WORK/boot-report.txt"
xorriso -osirrox on -indev "$WORK/candidate.iso" -extract /beatbox "$WORK/extracted" -end
diff -r "$WORK/payload" "$WORK/extracted"
(cd "$WORK/extracted" && sha256sum -c SHA256SUMS)
mv -n -- "$WORK/candidate.iso" "$FINAL"
[[ -f "$FINAL" && ! -e "$WORK/candidate.iso" ]]
cp -- "$WORK/boot-report.txt" "$OUT/boot-report.txt"
(cd "$OUT" && sha256sum "$(basename "$FINAL")" > "$(basename "$FINAL").sha256")
echo "Candidate built and payload verified: $FINAL"
echo "Boot catalog structure checked; VM/physical boot and Windows preservation NOT verified."
