#!/usr/bin/env bash
# Read-only compatibility checks; never install packages or request sudo.
set -euo pipefail
preflight() {
  local auto=${1:-0} source=${2:-.} target=jono release desktop major minor fs space tool home
  fail() { printf 'Preflight blocked: %s\n' "$*" >&2; return 1; }
  [[ $EUID -ne 0 ]] || { fail 'Run as the separate Mint administrator, without sudo.'; return 1; }
  [[ -r "$source/index.html" ]] || { fail 'BeatBox application missing.'; return 1; }
  for tool in sudo id getent uname findmnt df awk grep tr cut python3 xfconf-query xfce4-session hostnamectl install realpath mktemp; do
    command -v "$tool" >/dev/null || { fail "Required command missing: $tool"; return 1; }
  done
  [[ -r /etc/os-release ]] || { fail 'Cannot identify OS.'; return 1; }
  release=$(awk -F= '$1=="ID" {gsub(/"/,"",$2); print $2}' /etc/os-release)
  [[ $release == linuxmint ]] || { fail 'Linux Mint required.'; return 1; }
  release=$(awk -F= '$1=="VERSION_ID" {gsub(/"/,"",$2); print $2}' /etc/os-release)
  [[ $release =~ ^(21|22)(\.[0-9]+)?$ ]] || { fail 'Supported Mint series: 21 and 22; other versions need review.'; return 1; }
  # xfce4-session --version needs a display, so it fails over SSH or from a text
  # console even though Xfce is installed. Fall back to the package version.
  desktop=$(xfce4-session --version 2>/dev/null || true)
  if [[ -z $desktop ]] && command -v dpkg-query >/dev/null; then
    desktop=$(dpkg-query -W -f='${Version}' xfce4-session 2>/dev/null || true)
    [[ -n $desktop ]] && desktop="xfce4-session $desktop"
  fi
  [[ -n $desktop ]] || { fail 'Cannot identify Xfce version.'; return 1; }
  [[ $desktop =~ 4\.(18|20|22)([^0-9]|$) ]] || { fail 'Supported Xfce versions: 4.18, 4.20 and 4.22.'; return 1; }
  [[ $(uname -m) == x86_64 ]] || { fail '64-bit x86 Linux required.'; return 1; }
  fs=$(findmnt -n -o FSTYPE /) || { fail 'Cannot identify root filesystem.'; return 1; }
  case $fs in ext4|btrfs|xfs|f2fs) ;; *) fail 'Boot installed Mint on a persistent filesystem, not live media.'; return 1;; esac
  [[ $(id -un) != "$target" ]] || { fail 'Use separate administrator, not jono.'; return 1; }
  id -nG | tr ' ' '\n' | grep -qx sudo || { fail 'Current user must belong to sudo group.'; return 1; }
  for home in / /home /opt; do
    space=$(df -Pk "$home" | awk 'END {print $4}') || { fail "Cannot check space on $home"; return 1; }
    [[ $space =~ ^[0-9]+$ ]] && (( space >= 1048576 )) || { fail "Need 1 GiB free on $home"; return 1; }
  done
  if ((auto)); then
    [[ -d /etc/lightdm ]] && command -v lightdm >/dev/null || { fail 'LightDM required for autologin; use manual login instead.'; return 1; }
  fi
  if id "$target" >/dev/null 2>&1; then
    if id -nG "$target" | tr ' ' '\n' | grep -Eq '^(sudo|adm|root)$'; then fail 'Existing jono account is privileged.'; return 1; fi
    [[ $(getent passwd "$target" | cut -d: -f6) == /home/jono && -d /home/jono && ! -L /home/jono ]] || { fail 'Existing jono home is unexpected.'; return 1; }
  else
    command -v adduser >/dev/null || { fail 'adduser required to create Jono account.'; return 1; }
    [[ ! -e /home/jono && ! -L /home/jono ]] || { fail 'Existing home without account; inspect manually.'; return 1; }
  fi
  if ! command -v firefox >/dev/null; then
    command -v apt-get >/dev/null || { fail 'Firefox unavailable and APT missing.'; return 1; }
    printf 'NOTICE: Firefox will need installation via APT.\n'
  fi
  printf 'PASS: Mint %s, supported Xfce, x86_64, persistent root, separate administrator, available storage.\n' "$release"
}
preflight "$@"
