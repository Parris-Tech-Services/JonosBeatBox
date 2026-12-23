#!/usr/bin/env bash
# Offline ASUS commissioning: existing pinned installer, read-only report, reversible Jono-only low-spec settings.
set -euo pipefail
HERE=$(cd -- "$(dirname -- "$0")" && pwd)
ROOT=/opt/jonos-beatbox
STABLE=5bd1e269d9b895d05589eee36e84c754f47199b1e0dd43a5d04528bade40e0c6
INSTALLER=adf0d0276f8cc1410a515dd08f507de2dbc9914da3486ca9b54cf34d1fd49b9a
ZIP=0e3674369f7443fc0f9b9e9c8d7efaf8fa017615e7b19717a5bafa25e6696b3b
die(){ echo "STOP: $*" >&2; exit 1; }
hash(){ sha256sum -- "$1" | cut -d' ' -f1; }
checkfile(){ [[ -f "$1" && ! -L "$1" && $(hash "$1") == "$2" ]] || die "Missing or unexpected file: $1"; }
report(){
 python3 - <<'PY'
import pathlib, re, subprocess, shutil, json
def read(p):
    try: return pathlib.Path(p).read_text().strip()
    except OSError: return ""
def run(*args):
    try: return subprocess.run(args, capture_output=True, text=True, timeout=6, env={"PATH":"/usr/sbin:/usr/bin:/sbin:/bin","LC_ALL":"C"}).stdout
    except (OSError,subprocess.TimeoutExpired): return ""
def clean(s): return re.sub(r"[^a-zA-Z0-9 ._()+:/-]", "", s)[:160]
print("=== BeatBox local commissioning report ===")
print("Model:",clean(read("/sys/class/dmi/id/product_name")) or "unknown")
cpu=re.search(r"^model name\s*:\s*(.+)$",read("/proc/cpuinfo"),re.M)
print("CPU:",clean(cpu.group(1)) if cpu else "unknown")
for k,v in re.findall(r"^(MemTotal|MemAvailable|SwapTotal|SwapFree):\s+(\d+) kB",read("/proc/meminfo"),re.M): print(k+":",int(v)//1024,"MiB")
print("Boot:","UEFI" if pathlib.Path("/sys/firmware/efi").is_dir() else "legacy/unknown")
print("Root filesystem:",clean(run("findmnt","-n","-o","FSTYPE","/").strip()))
for line in run("lspci","-nn").splitlines():
    if re.search(r"VGA compatible controller|3D controller|Display controller|Audio device",line):
        print("PCI:",clean(line))
try:
    for d in json.loads(run("lsblk","-b","-J","-d","-o","SIZE,TYPE,ROTA,TRAN,RM"))["blockdevices"]:
        if d.get("type")=="disk": print("Disk:",d.get("size"),"bytes; rotational:",d.get("rota"),"; transport:",clean(str(d.get("tran") or "unknown")))
except (ValueError,KeyError,TypeError): print("Disk inventory unavailable")
for p in sorted(pathlib.Path("/sys/class/thermal").glob("thermal_zone*")):
    t=read(p/"temp")
    if t.isdigit() and 0<int(t)<150000: print("Temperature",clean(read(p/"type")),round(int(t)/1000,1),"C")
# Session commands need the actual desktop environment; preserve it, but don't print device names.
import os
for args,label in [(("pactl","list","short","sources"),"Audio sources"),(("pactl","list","short","sinks"),"Audio sinks")]:
    try:
        q=subprocess.run(args,capture_output=True,text=True,timeout=5)
        print(label+":",len(q.stdout.splitlines()) if q.returncode==0 else "unavailable in this session")
    except (OSError,subprocess.TimeoutExpired): print(label+": unavailable")
# SMART is a read-only query, not a surface test. Never prompt or install packages.
smart=shutil.which("smartctl")
if smart:
    try:
        disks=json.loads(run("lsblk","-b","-J","-d","-o","NAME,TYPE,TRAN,RM"))["blockdevices"]
        for d in disks:
            name=str(d.get("name",""))
            if d.get("type")!="disk" or d.get("rm") not in (False,0,"0") or d.get("tran") not in ("sata","ata","nvme") or not re.fullmatch(r"(sd[a-z]+|nvme[0-9]+n[0-9]+)",name): continue
            cmd=[smart,"-H","/dev/"+name]
            q=subprocess.run(cmd if os.geteuid()==0 else ["sudo","-n",*cmd],capture_output=True,text=True,timeout=10)
            match=re.search(r"SMART (?:overall-health self-assessment test result|Health Status):\s*(PASSED|OK|FAILED|BAD)",q.stdout,re.I)
            print("Internal disk SMART:",match.group(1) if match else "unavailable (permissions or device support)")
    except (OSError,subprocess.TimeoutExpired,ValueError,KeyError,TypeError): print("SMART unavailable; use Mint Disks")
else: print("SMART utility unavailable; use Mint Disks on the confirmed internal drive")
print("Low-spec baseline: existing lite startup and Jono-only reduced-motion preference.")
print("Physical microphone, speaker, disk-health and performance checks are not proven by this report.")
print("No serials, IPs or recordings collected. No uploads.")
PY
}
media(){
 checkfile "$HERE/bb.sh" "$INSTALLER"
 [[ -s "$HERE/beatbox.tar.gz" ]] || die "Stable archive missing"
 # Candidate is optional and cannot change stable automatically.
 if [[ -e "$HERE/creature-40-integrated-candidate.zip" ]]; then
   checkfile "$HERE/creature-40-integrated-candidate.zip" "$ZIP"
   echo "Creature Quest candidate ZIP verified; kept separate from stable."
 fi
}
target(){
 [[ $EUID -ne 0 ]] || die "Run from the separate administrator, without sudo"
 grep -Eq '^ID="?linuxmint"?$' /etc/os-release || die "Linux Mint required"
 case "$(findmnt -n -o FSTYPE /)" in ext4|btrfs|xfs|f2fs) ;; *) die "Boot installed Mint, not live USB";; esac
 [[ $(cat /sys/class/dmi/id/product_name 2>/dev/null) == X556UV ]] || die "Expected ASUS X556UV; no changes made"
 [[ $(id -un) != jono ]] && id -nG | tr ' ' '\n' | grep -qx sudo || die "Separate sudo administrator required"
}
verify(){
 checkfile "$ROOT/index.html" 649ef7a5f74c2a36488b1bbe5654395130504143888c5361400f2a08cc5901ab
 checkfile "$ROOT/drum-tutor.html" db0d43b8c6e8943dbf4c122dd15f630048832c4a4f10c848a74ea39d419d4162
 checkfile "$ROOT/beat-lab.html" "$STABLE"
 [[ -s "$ROOT/launch.py" && -s "$ROOT/desktop-session.sh" ]] || die "Launcher missing"
 id jono >/dev/null || die "Jono account missing"
 ! id -nG jono | tr ' ' '\n' | grep -Eq '^(sudo|adm|root)$' || die "Jono account privileged"
 grep -q '^autologin-user=jono$' /etc/lightdm/lightdm.conf.d/90-jonos-beatbox.conf || die "Autologin configuration missing"
 echo "PASS: installed stable page hashes, standard account and autologin configuration."
}
low_spec(){
 # Do not overwrite an existing deliberate motion preference. User owns the profile.
 sudo -H -u jono python3 - <<'PY'
import pathlib, os
p=pathlib.Path.home()/".local/share/jonos-beatbox/firefox"
p.mkdir(parents=True,exist_ok=True,mode=0o700)
f=p/"user.js"
if f.is_symlink() or (f.exists() and not f.is_file()): raise SystemExit("Unexpected profile preference path")
old=f.read_text() if f.exists() else ""
prefs=p/"prefs.js"
if "ui.prefersReducedMotion" in old or (prefs.is_file() and "ui.prefersReducedMotion" in prefs.read_text(errors="replace")):
    print("Existing reduced-motion setting preserved.")
else:
    with f.open("a") as out: out.write('\n// BeatBox ASUS low-spec default; to undo: remove this line and reset ui.prefersReducedMotion in about:config.\nuser_pref("ui.prefersReducedMotion", 1);\n')
    os.chmod(f,0o600)
    print("Low-spec preference set in Jono Firefox profile only.")
PY
}
main(){
case "${1:-check}" in
 check) media; bash "$HERE/bb.sh" prepare; report; echo "USB ready; no installation performed.";;
 report) report;;
 install)
   target; media
   [[ ! -e "$ROOT" && ! -L "$ROOT" ]] || die "BeatBox already exists; do not rerun over an existing installation"
   report
   command -v firefox >/dev/null || die "Firefox missing; install it from Mint first"
   bash "$HERE/bb.sh" install
   verify
   low_spec
   sync
   echo "COMMISSIONING SOFTWARE CHECKS PASSED. Restart, then test real audio and Windows dual boot."
   ;;
 verify) target; verify; report;;
 *) die "Usage: bash asus.sh [check|report|install|verify]";;
esac
}
if [[ ${BASH_SOURCE[0]} == "$0" ]]; then main "$@"; fi
