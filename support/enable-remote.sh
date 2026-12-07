#!/usr/bin/env bash
# Temporary remote-support helper for the C260 Linux Mint LIVE session.
#
# Run once, as:  sudo bash enable-remote.sh
#
# It installs an SSH server and authorises ONE throwaway key so the stuck
# installer can be diagnosed. Nothing else is changed. Everything lives in the
# live session's RAM, so rebooting removes it; or undo with:
#     sudo rm ~/.ssh/authorized_keys && sudo apt-get remove -y openssh-server
set -euo pipefail

KEY='ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIKisPokdO7UBnwz/G80E5d4z62R5P4VHIT/z6aBT44t dsh-temp-beatbox-support'

[[ ${EUID:-$(id -u)} -eq 0 ]] || { echo "Run with sudo: sudo bash $0" >&2; exit 1; }
USER_NAME="${SUDO_USER:-}"
[[ -n $USER_NAME && $USER_NAME != root ]] || { echo "Run as: sudo bash $0 (not from a root shell)" >&2; exit 1; }

HOME_DIR=$(getent passwd "$USER_NAME" | cut -d: -f6)
[[ -d $HOME_DIR ]] || { echo "Cannot find home directory for $USER_NAME" >&2; exit 1; }

echo "Installing the SSH server (a couple of minutes on this hardware)..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq || true
apt-get install -y -qq openssh-server || { echo "Could not install openssh-server (no internet?)" >&2; exit 1; }

mkdir -p "$HOME_DIR/.ssh"
touch "$HOME_DIR/.ssh/authorized_keys"
grep -qxF "$KEY" "$HOME_DIR/.ssh/authorized_keys" \
  || printf '%s\n' "$KEY" >> "$HOME_DIR/.ssh/authorized_keys"
chmod 700 "$HOME_DIR/.ssh"
chmod 600 "$HOME_DIR/.ssh/authorized_keys"
chown -R "$USER_NAME": "$HOME_DIR/.ssh"

systemctl enable --now ssh >/dev/null 2>&1 || service ssh start >/dev/null 2>&1 || true

echo
echo "Done. Remote support can now connect as:  $USER_NAME"
echo "Addresses to report back:"
ip -4 -o addr show scope global 2>/dev/null | awk '{printf "  %s  %s\n", $2, $4}' || true
echo
echo "Undo later with: sudo rm ~/.ssh/authorized_keys && sudo apt-get remove -y openssh-server"
