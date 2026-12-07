#!/usr/bin/env bash
set -euo pipefail
script=${1:-$(cd "$(dirname "$0")/.." && pwd)/preflight-linux.sh}
if ((EUID==0)); then echo 'Run fixture tests as an unprivileged user.' >&2; exit 1; fi
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
printf '<html></html>\n' > "$work/index.html"
# Load the function only, not its entrypoint. All command probes are overridden below.
source <(sed '$d' "$script")
os_id=linuxmint; os_version=22.3; xfce_version='xfce4-session 4.20.2 (Xfce 4.20)'; arch=x86_64; filesystem=ext4; user=admin; groups='admin sudo'; free_kib=2097152; target_exists=0; target_groups=jono
awk() { if [[ ${*: -1} == /etc/os-release ]]; then if [[ $* == *VERSION_ID* ]]; then echo "$os_version"; else echo "$os_id"; fi; else /usr/bin/awk "$@"; fi; }
sudo() { echo 'Unexpected sudo invocation' >&2; return 99; }
xfconf-query() { :; }
xfce4-session() { echo "$xfce_version"; }
uname() { echo "$arch"; }
findmnt() { echo "$filesystem"; }
id() { case "$*" in -un) echo "$user";; -nG) echo "$groups";; '-nG jono') echo "$target_groups";; jono) ((target_exists));; *) return 1;; esac; }
df() { printf 'Filesystem 1024-blocks Used Available Capacity Mounted on\n/dev/test 3000000 1 %s 1%% /\n' "$free_kib"; }
adduser() { echo 'Unexpected account creation' >&2; return 99; }
firefox() { :; }
pass=0
ok() { local report; report=$(preflight 0 "$work" 2>&1) || { printf '%s\n' "$report"; return 1; }; grep -q 'PASS:' <<< "$report"; pass=$((pass+1)); }
reject() { local expected=$1 report; if report=$(preflight 0 "$work" 2>&1); then echo "Unexpected success: $expected"; return 1; fi; grep -Fq "$expected" <<< "$report" || { printf '%s\n' "$report"; return 1; }; pass=$((pass+1)); }
ok
os_id=ubuntu; reject 'Linux Mint required'; os_id=linuxmint
os_version=20.3; reject 'Supported Mint series'; os_version=22.3
xfce_version='xfce4-session 4.12 (Xfce 4.12)'; reject 'Supported Xfce versions'; xfce_version='xfce4-session 4.20.2 (Xfce 4.20)'
arch=i686; reject '64-bit'; arch=x86_64
filesystem=overlay; reject 'persistent filesystem'; filesystem=ext4
user=jono; reject 'separate administrator'; user=admin
groups=admin; reject 'sudo group'; groups='admin sudo'
free_kib=1024; reject '1 GiB'; free_kib=2097152
free_kib=invalid; reject '1 GiB'; free_kib=2097152
target_exists=1; target_groups='jono sudo'; reject 'privileged'; target_exists=0
rm "$work/index.html"; reject 'application missing'
echo "PASS: $pass compatibility cases, no privileged actions."
