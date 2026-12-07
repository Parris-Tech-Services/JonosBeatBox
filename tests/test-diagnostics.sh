#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")" && pwd)"
script="${1:-$root/../diagnose-linux.sh}"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cat > "$tmp/lsblk" <<'SH'
#!/bin/sh
printf '%s\n' '{"blockdevices":[{"size":500000000000,"type":"disk","rota":true,"rm":false,"tran":"sata","serial":"SECRET_SERIAL","name":"SECRET_DISK"},{"size":16,"type":"loop"}]}'
SH
cat > "$tmp/pactl" <<'SH'
#!/bin/sh
printf '1\tSECRET_AUDIO_NAME\tmodule\n'
SH
cat > "$tmp/xrandr" <<'SH'
#!/bin/sh
printf 'SECRET_SCREEN connected\n   1600x900 60.00*\n'
SH
cat > "$tmp/lspci" <<'SH'
#!/bin/sh
printf '00:02.0 0300: 8086:0f31 (rev 0a)\n'
SH
cat > "$tmp/findmnt" <<'SH'
#!/bin/sh
printf 'ext4\n'
SH
chmod +x "$tmp"/*
bash -n "$script"
report=$(PATH="$tmp:$PATH" DISPLAY=:99 bash "$script")
grep -q '500000000000' <<< "$report"
grep -q '8086:0f31' <<< "$report"
grep -q '1600x900' <<< "$report"
grep -q 'Audio sources: 1' <<< "$report"
grep -q 'Root filesystem: ext4' <<< "$report"
! grep -q 'SECRET_' <<< "$report"
printf '#!/bin/sh\nexit 1\n' > "$tmp/lsblk"
report=$(PATH="$tmp:$PATH" bash "$script")
grep -q 'Storage inventory unavailable' <<< "$report"
grep -q 'No settings changed. No data uploaded.' <<< "$report"
echo 'PASS: syntax, disk inventory, PCI IDs, screen resolution, audio count, filesystem, redaction, failed probe and privacy notice (9 checks).'
