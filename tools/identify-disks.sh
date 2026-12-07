#!/usr/bin/env bash
# Jono's BeatBox — identify the Mint installation media vs the intended OS disk.
#
# READ-ONLY. This script never writes to a disk. It exists to satisfy master
# backlog task 1: before any destructive action, prove which physical disk is
# which by model, serial and size rather than by /dev/sdX letter, because those
# letters change between boots depending on USB enumeration order.
#
# Usage:
#   bash tools/identify-disks.sh          # human-readable report
#   bash tools/identify-disks.sh --json   # machine-readable report
#
# Exit codes:
#   0  exactly one OS-disk candidate identified (and, if present, one install media)
#   2  ambiguous: zero or multiple OS-disk candidates, or multiple install media
#   3  required tools unavailable
set -euo pipefail

JSON_MODE=0
case "${1:-}" in
  --json) JSON_MODE=1 ;;
  "" ) ;;
  -h|--help) sed -n '2,16p' "$0"; exit 0 ;;
  *) echo "Unknown argument: $1" >&2; exit 2 ;;
esac

command -v lsblk >/dev/null 2>&1 || { echo "lsblk not found (util-linux)." >&2; exit 3; }
command -v python3 >/dev/null 2>&1 || { echo "python3 not found." >&2; exit 3; }

# -b = bytes, so sizes can be compared exactly. JSON avoids fragile column parsing.
# The lsblk output goes to a file, not stdin: `python3 -` reads its *program*
# from stdin, so a heredoc and a pipe into python cannot coexist here.
LSBLK_JSON=$(mktemp)
trap 'rm -f -- "$LSBLK_JSON"' EXIT
lsblk -J -b -o NAME,SIZE,TYPE,ROTA,TRAN,MODEL,SERIAL,FSTYPE,MOUNTPOINT > "$LSBLK_JSON" 2>/dev/null \
  || { echo "lsblk could not read the block devices." >&2; exit 3; }

JSON_MODE="$JSON_MODE" python3 - "$LSBLK_JSON" <<'PY'
import json, os, sys

data = json.load(open(sys.argv[1]))
json_mode = os.environ.get("JSON_MODE") == "1"
ISO_TYPES = {"iso9660", "udf"}
INTERNAL_TRANSPORTS = {"sata", "ata", "nvme", "scsi", "", None}
GIB = 1024 ** 3

def gib(n):
    try:
        return f"{int(n) / GIB:.1f} GiB"
    except (TypeError, ValueError):
        return "?"

media, targets, unknown = [], [], []

for dsk in data.get("blockdevices", []):
    if dsk.get("type") != "disk":
        continue
    kids = dsk.get("children") or []
    fstypes = {(k.get("fstype") or "").lower() for k in kids}
    labels = {(k.get("mountpoint") or "") for k in kids}
    tran = dsk.get("tran")
    tran_l = (tran or "").lower()
    rec = {
        "name": dsk.get("name"),
        "model": (dsk.get("model") or "").strip() or "unknown",
        "serial": (dsk.get("serial") or "").strip() or "unknown",
        "size": dsk.get("size"),
        "size_human": gib(dsk.get("size")),
        "transport": tran or "unknown",
        "rotational": bool(dsk.get("rota")),
        "filesystems": sorted(f for f in fstypes if f),
        "mountpoints": sorted(p for p in labels if p),
    }
    has_iso = bool(fstypes & ISO_TYPES)
    # A USB disk that carries an ISO9660/UDF filesystem is the Mint write target.
    if tran_l == "usb" and has_iso:
        rec["role"] = "INSTALL MEDIA"
        media.append(rec)
    # An internal (non-USB) disk with no optical filesystem is an OS candidate.
    elif tran_l in INTERNAL_TRANSPORTS and not has_iso:
        rec["role"] = "OS DISK CANDIDATE"
        targets.append(rec)
    else:
        rec["role"] = "UNCLASSIFIED - do not touch"
        unknown.append(rec)

rows = [d for d in data.get("blockdevices", []) if d.get("type") == "disk"]
if len(targets) == 1:
    verdict = "ok"
    code = 0
elif len(targets) == 0:
    verdict = "no OS disk candidate found"
    code = 2
else:
    verdict = f"{len(targets)} OS disk candidates - ambiguous, refuse to continue"
    code = 2
if len(media) > 1:
    verdict = f"{len(media)} installation media found - ambiguous, refuse to continue"
    code = 2

result = {
    "verdict": verdict,
    "exit_code": code,
    "install_media": media,
    "os_disk_candidates": targets,
    "unclassified": unknown,
    "total_disks": len(rows),
}

if json_mode:
    print(json.dumps(result, indent=2))
    sys.exit(code)

def table(records, title):
    if not records:
        return
    print(title)
    print(f"  {'device':<10} {'role':<19} {'model':<22} {'serial':<18} {'size':>10} {'transport':<9} {'type':<6} filesystem")
    for r in records:
        kind = "HDD" if r["rotational"] else "SSD"
        fs = ",".join(r["filesystems"]) or "-"
        print(f"  {'/dev/' + r['name']:<10} {r['role']:<19} {r['model'][:22]:<22} {r['serial'][:18]:<18} "
              f"{r['size_human']:>10} {r['transport']:<9} {kind:<6} {fs}")
    print()

print("=" * 104)
print("Jono's BeatBox — disk identification (READ-ONLY, nothing has been changed)")
print("=" * 104)
print()
if not rows:
    print("No physical disks visible. If this is unexpected, check the SATA/USB connection.")
table(media + targets, "Disks:")
table(unknown, "Unclassified disks (never select these):")
print(f"Verdict: {verdict}")
print()
if code == 0 and targets:
    t = targets[0]
    print("The OS disk is:")
    print(f"  /dev/{t['name']}  {t['model']}  serial {t['serial']}  {t['size_human']}  ({t['transport']})")
    print()
    print("Record this model + serial + size. Before choosing any installer option that")
    print("erases a disk, confirm the size shown in the installer matches this row.")
if media:
    m = media[0]
    print()
    print("The Mint installation media is:")
    print(f"  /dev/{m['name']}  {m['model']}  serial {m['serial']}  {m['size_human']}  ({m['transport']}, ISO9660)")
    print("  This is the disk you boot FROM. Never choose it as an installation destination.")
elif code == 0:
    print("No installation media is attached - normal on an already-installed system.")
print()
print("Disk letters (/dev/sda, /dev/sdb) are NOT stable between boots. Always identify")
print("by model, serial and size, as above.")
sys.exit(code)
PY
