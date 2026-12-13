#!/usr/bin/env bash
# Run as root on the Lenovo only when the owner is ready to gift the machine.
# Removes the key-only automation administrator. Owner admin and break-glass
# recovery accounts are left untouched.
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "Run as root" >&2; exit 1; }
[[ ${1:-} == "--confirm" ]] || { echo "Refusing without --confirm"; exit 2; }
id beatboxadmin >/dev/null || { echo "beatboxadmin missing; stop" >&2; exit 3; }
id beatboxrecovery >/dev/null || { echo "beatboxrecovery missing; stop" >&2; exit 4; }
backup="/var/lib/jonos-beatbox/automation-access-$(date +%Y%m%d-%H%M%S)"
install -d -m 0700 "$backup"
cp -a /etc/sudoers.d/90-beatboxops "$backup/" 2>/dev/null || true
cp -a /home/beatboxops/.ssh/authorized_keys "$backup/" 2>/dev/null || true
rm -f /etc/sudoers.d/90-beatboxops
if id beatboxops >/dev/null 2>&1; then
  pkill -u beatboxops 2>/dev/null || true
  userdel -r beatboxops
fi
echo "Removed beatboxops. Backup in $backup"
echo "Remove the Mac key ~/.ssh/beatboxops_ed25519 and its .pub file separately."
