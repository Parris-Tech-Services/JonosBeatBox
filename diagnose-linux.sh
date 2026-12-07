#!/usr/bin/env bash
# Read-only hardware inventory. Run on the C260, without sudo.
set -u
printf '\n=== OS and architecture ===\n'
grep -E '^(PRETTY_NAME|VERSION_ID|ID)=' /etc/os-release 2>/dev/null || true
uname -m
printf '\n=== Boot mode ===\n'
if [[ -d /sys/firmware/efi ]]; then echo UEFI; else echo Legacy-or-unknown; fi
printf '\n=== CPU and memory ===\n'
lscpu | grep -E '^(Architecture|CPU\(s\)|Model name|Core\(s\) per socket|Thread\(s\) per core):' || true
free -h
swapon --show=TYPE,SIZE,USED,PRIO 2>/dev/null || true
printf '\n=== Disks (no serial numbers) ===\n'
lsblk -o NAME,PATH,SIZE,TYPE,ROTA,TRAN,MODEL,RM
printf '\n=== Root filesystem ===\n'
findmnt -no SOURCE,FSTYPE,TARGET /
df -h /
printf '\n=== Hardware controllers ===\n'
if command -v lspci >/dev/null; then
  lspci -nn | grep -Ei 'VGA|display|audio|ethernet|network' || true
fi
printf '\n=== Audio ===\n'
if command -v pactl >/dev/null; then pactl list short sources; pactl list short sinks; fi
printf '\n=== Screen ===\n'
if command -v xrandr >/dev/null && [[ -n ${DISPLAY:-} ]]; then xrandr --current | grep -E ' connected|[0-9]+x[0-9]+.*\*' || true; fi
printf '\n=== SMART availability ===\n'
if command -v smartctl >/dev/null; then
  echo 'SMART tool available. Inspect the confirmed destination disk in Mint Disks or run a read-only smartctl -H -A with sudo against the correct disk.'
else
  echo 'Use Mint Disks > SMART Data & Self-Tests if supported. Not yet checked.'
fi
echo 'No disks or settings were modified. Review output before sharing; do not publish serial numbers, IPs or private paths.'
