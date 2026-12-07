#!/usr/bin/env bash
# Read-only, privacy-minimised inventory. No sudo, networking or disk writes.
set -eu
exec python3 - <<'PY'
import json, os, pathlib, platform, re, subprocess

def run(*args):
    try:
        p = subprocess.run(args, capture_output=True, text=True, timeout=5, env={**os.environ, 'LC_ALL': 'C'})
        return p.stdout if p.returncode == 0 else ''
    except (OSError, subprocess.TimeoutExpired):
        return ''

def read(path):
    try:
        return pathlib.Path(path).read_text()
    except OSError:
        return ''

def show(label, value):
    print(f'{label}: {value}')

def number(value):
    return value if type(value) is int and value >= 0 else 'unavailable'

print('=== BeatBox hardware report v2 (no serials, usernames, hostnames or IPs) ===')
os_info = read('/etc/os-release')
for key in ('ID', 'VERSION_ID'):
    match = re.search(r'^'+key+r'="?([a-zA-Z0-9._-]+)"?$', os_info, re.M)
    show(key, match.group(1) if match else 'unavailable')
arch = platform.machine()
show('Architecture', arch if arch in ('x86_64','aarch64','i686','i386') else 'other')
show('Boot mode', 'UEFI' if pathlib.Path('/sys/firmware/efi').is_dir() else 'Legacy or unknown')
show('Logical CPUs', number(os.cpu_count()))
mem = dict(re.findall(r'^(MemTotal|MemAvailable|SwapTotal|SwapFree):\s+(\d+) kB$', read('/proc/meminfo'), re.M))
for key in ('MemTotal','MemAvailable','SwapTotal','SwapFree'):
    show(key+' MiB', int(mem[key])//1024 if key in mem else 'unavailable')
try:
    stat = os.statvfs('/')
    show('Root free MiB', stat.f_bavail*stat.f_frsize//1048576)
except OSError:
    show('Root free MiB', 'unavailable')
fstype = run('findmnt','-n','-o','FSTYPE','/').strip()
show('Root filesystem', fstype if fstype in ('ext4','btrfs','xfs','overlay','squashfs','f2fs','tmpfs') else 'other or unavailable')
print('\n=== Storage (anonymous disk numbers, not device paths) ===')
try:
    disks = json.loads(run('lsblk','-b','-J','-d','-o','SIZE,TYPE,ROTA,TRAN,RM'))['blockdevices']
    disks = [d for d in disks if d.get('type') == 'disk']
    for i,d in enumerate(disks,1):
        tran = d.get('tran')
        show(f'Disk {i}', {'bytes':number(d.get('size')), 'rotational':d.get('rota') in (True,1,'1'), 'removable':d.get('rm') in (True,1,'1'), 'transport':tran if tran in ('sata','ata','usb','nvme','sas','scsi','mmc') else 'unknown'})
    if not disks:
        print('No physical disks reported; inspect locally.')
except (ValueError, KeyError, TypeError, AttributeError):
    print('Storage inventory unavailable; inspect locally.')
print('\n=== Controllers (PCI IDs only) ===')
for line in run('lspci','-n').splitlines():
    match = re.fullmatch(r'\S+\s+([0-9a-fA-F]{4}):\s+([0-9a-fA-F]{4}:[0-9a-fA-F]{4})(?:\s+\(rev [0-9a-fA-F]{2}\))?',line.strip())
    if match and match.group(1)[:2] in ('02','03','04'):
        show('PCI class '+match.group(1),match.group(2))
print('\n=== Audio and display (no device names) ===')
for kind in ('sources','sinks'):
    data=run('pactl','list','short',kind)
    show('Audio '+kind, len([line for line in data.splitlines() if re.match(r'^\d+\s',line)]) if data else 'none or unavailable')
resolutions=re.findall(r'(?m)^\s*(\d{2,5}x\d{2,5})\s+[^\n]*\*',run('xrandr','--current')) if os.environ.get('DISPLAY') else []
show('Active display modes', ', '.join(sorted(set(resolutions))) or 'unavailable')
show('SMART', 'not checked; use Mint Disks on the confirmed destination')
print('No settings changed. No data uploaded. Physical checks still required.')
PY
