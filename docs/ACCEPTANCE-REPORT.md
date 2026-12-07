# First-boot acceptance report — Lenovo C260 / Jono's BeatBox

**Task 20.** A template for recording what was actually observed on the physical machine.
Copy this file, fill it in as each check is performed, and keep the completed copy out of the
public repository if it contains serial numbers, addresses or family details.

**Rule:** a row is `PASS` only with evidence attached (command output, photo, timing). If it
cannot be tested, it is `BLOCKED` with the reason — never left blank and never assumed.

---

## 1. Report metadata

| Field | Value |
| --- | --- |
| Report date (local, AEDT) | |
| Operator | |
| Machine | Lenovo C260 AIO |
| Firmware mode | UEFI / Legacy (from `/sys/firmware/efi`) |
| Installation media | 120,033,041,408 B Seagate Expansion, Mint 22.3 XFCE ISO |
| ISO SHA-256 verified | `45a835b5dddaf40e84d776549e0b19b3fbd49673b6cc6434ebddbfcd217df776` |
| Installed OS | Linux Mint 22.3 (Zena) Xfce 64-bit |
| Kernel | `uname -r` |
| BeatBox build installed | commit SHA from `go.sh`/`install.sh` output |
| Setup command used | `bash go.sh` / `bash install.sh` (circle one) |

## 2. Hardware identity (tasks 2, 3)

Record serial numbers **locally only** — do not paste them into the public repo.

| Item | Value | Evidence |
| --- | --- | --- |
| CPU model | | `lscpu \| grep 'Model name'` |
| Cores / threads | | `nproc` |
| RAM installed | | `free -h` |
| RAM slots / max | | `sudo dmidecode -t memory` (local only) |
| Destination disk model | | `lsblk -o NAME,SIZE,ROTA,TRAN,MODEL` |
| Destination disk capacity | | same |
| Disk serial (local only) | | `sudo smartctl -i /dev/sda` |
| GPU / driver | | `lspci -nn \| grep -i vga` |
| Audio chip | | `lspci -nn \| grep -i audio` |
| Network chip | | `lspci -nn \| grep -i net` |
| Screen resolution | | `xrandr --current` |

## 3. Storage health (task 5)

| Check | Result | Evidence |
| --- | --- | --- |
| SMART supported | yes / no | `sudo smartctl -H /dev/sda` |
| Overall verdict | PASSED / FAILED / unsupported | same |
| Reallocated sectors | | `sudo smartctl -A /dev/sda` (local only) |
| Pending sectors | | same |
| Self-test history | | `sudo smartctl -l selftest /dev/sda` |

> If SMART is unsupported or reports failure, record `BLOCKED` and discuss replacement before
> relying on this machine for the gift.

## 4. Memory and free space (task 6)

| Check | Value | Evidence |
| --- | --- | --- |
| RAM total / available | | `free -h` |
| Swap present | | `swapon --show` |
| Root free space | | `df -h /` |
| Upgrade decision | not needed / SSD / RAM / both | reasoned note |

## 5. Installation and boot (task 7)

| Step | Result | Evidence |
| --- | --- | --- |
| Booted from installation media | PASS / FAIL | screenshot/photo |
| Installer offered correct destination disk | PASS / FAIL | size on Installation Type screen |
| Installation completed without error | PASS / FAIL | installer final screen |
| Media removed before first boot | PASS / FAIL | |
| Cold boot into installed Mint | PASS / FAIL | wall clock time, from power-on to desktop |
| Root filesystem on internal disk | PASS / FAIL | `findmnt -no SOURCE /` |

## 6. Peripherals and hardware (task 8)

| Check | Result | Evidence |
| --- | --- | --- |
| Native resolution, no flicker | PASS / FAIL | |
| Brightness control works | PASS / FAIL | |
| Built-in speakers output | PASS / FAIL | test tone / video |
| Headphone output | PASS / FAIL | |
| Built-in microphone records | PASS / FAIL | `arecord -f cd -d 5 /tmp/t.wav` then play back |
| Microphone not permanently muted | PASS / FAIL | `alsamixer`, unmuted + gain |
| Keyboard all keys | PASS / FAIL | |
| Mouse / touchpad | PASS / FAIL | |
| Front and rear USB ports | PASS / FAIL | |
| WiFi connects and survives reboot | PASS / FAIL | |
| Ethernet (if used) | PASS / FAIL | |

## 7. Thermals and cooling (task 9)

| Check | Value | Evidence |
| --- | --- | --- |
| Idle temperature | | `sensors` or `cat /sys/class/thermal/thermal_zone*/temp` |
| Temperature after 30 min practice | | same |
| Fan audible, not grinding | PASS / FAIL | observation |
| Vents clear, no dust blockage | PASS / FAIL | visual |
| Thermal throttling observed | yes / no | `dmesg \| grep -i throttl` |

## 8. Accounts and recovery (task 10)

| Check | Result | Evidence |
| --- | --- | --- |
| Separate administrator account exists | PASS / FAIL | `id` / Users settings |
| Jono's account is **not** in `sudo` | PASS / FAIL | `id -nG jono` |
| Logout from Jono returns to admin login | PASS / FAIL | |
| Admin can log back in after reboot | PASS / FAIL | |
| Recovery path documented and reachable | PASS / FAIL | link to recovery notes |

## 9. BeatBox application acceptance

| Check | Result | Evidence |
| --- | --- | --- |
| Launches fullscreen on login | PASS / FAIL | |
| Microphone permission granted once, remembered after reboot | PASS / FAIL | |
| All seven visual modes render | PASS / FAIL | one screenshot each |
| Demo mode works with no microphone | PASS / FAIL | |
| Real drum hits register | PASS / FAIL | hit counter after 30 strikes |
| Fast playing is not dropped | PASS / FAIL | 16th notes at ~160 BPM, counter accuracy |
| Works with network disabled | PASS / FAIL | unplug/disable WiFi |
| Preferences persist across reboot | PASS / FAIL | change sensitivity, reboot, check |
| Alt+F4 / exit returns to desktop | PASS / FAIL | |
| 30-minute soak: no freeze, no memory climb | PASS / FAIL | `free -h` before/after |
| Screen does not blank while in use | PASS / FAIL | 10 min idle-less observation |

## 10. Performance measurements

| Metric | Value |
| --- | --- |
| Cold boot to login screen (s) | |
| Login to BeatBox fullscreen (s) | |
| Rendered FPS (HUD) | |
| CPU load during practice (`uptime`) | |
| Memory used during practice | |

## 11. Verdict

| Area | Status | Blocking issue |
| --- | --- | --- |
| Installation and boot | PASS / FAIL / BLOCKED | |
| Peripherals | PASS / FAIL / BLOCKED | |
| Thermals | PASS / FAIL / BLOCKED | |
| Accounts and recovery | PASS / FAIL / BLOCKED | |
| BeatBox application | PASS / FAIL / BLOCKED | |

**Overall:** PASS / FAIL / BLOCKED
**Signed off by:** ______________________ **Date:** ______________

## 12. Redaction checklist before publishing anything

- [ ] No disk serial numbers
- [ ] No MAC addresses or IPs
- [ ] No Wi-Fi SSID or credentials
- [ ] No full paths containing the family name
- [ ] No screenshots showing personal files, email or browser history
