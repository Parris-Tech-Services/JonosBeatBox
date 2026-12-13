#!/bin/bash
# Atomic local password rotation with a root-only old-password backup.
# Run as root (for example through the beatboxops automation account).
set -euo pipefail
user="${1:?usage: rotate-admin-password.sh USER}"
[[ "$(id -u)" == 0 ]] || { echo "must run as root" >&2; exit 1; }
getent passwd "$user" >/dev/null || { echo "unknown user: $user" >&2; exit 1; }

old_line=$(getent shadow "$user")
old_hash=${old_line#*:}; old_hash=${old_hash%%:*}
[[ "$old_hash" == \$6\$* ]] || { echo "refusing: expected SHA-512 shadow hash" >&2; exit 1; }

backup_dir=/var/backups/jonos-beatbox
install -d -m 0700 "$backup_dir"
backup="$backup_dir/${user}.shadow.$(date +%Y%m%d-%H%M%S)"
umask 077
printf '%s\n' "$old_line" > "$backup"

new=$(openssl rand -base64 24 | tr -d '\n')
printf '%s:%s\n' "$user" "$new" | chpasswd

new_hash=$(getent shadow "$user"); new_hash=${new_hash#*:}; new_hash=${new_hash%%:*}
salt=${new_hash#\$6\$}; salt=${salt%%\$*}
if [[ "$(openssl passwd -6 -salt "$salt" "$new")" != "$new_hash" ]]; then
  printf '%s:%s\n' "$user" "$old_hash" | chpasswd -e
  echo "verification failed; old hash restored" >&2
  exit 1
fi

umask 077
printf '%s' "$new" > "/root/.rotation-$user"
echo "rotated $user; new secret in /root/.rotation-$user; old shadow backup $backup"
