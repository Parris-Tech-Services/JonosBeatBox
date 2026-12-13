# Lenovo C260 — hardware and storage evidence

Read-only inventory recorded on the physical machine on 13 December 2026. No serial numbers, MAC addresses, IP addresses or account credentials are included.

## Identity and firmware

- Model: Lenovo C260 all-in-one.
- Firmware: UEFI (Linux booted from the internal disk through the shim/GRUB path).
- OS: Linux Mint 22.3, kernel 6.14.0-37-generic, x86-64.
- CPU: Intel Celeron J1800, 2 cores / 2 threads, 2.41 GHz nominal (reported range 1.33–2.58 GHz).
- RAM: 3.7 GiB total, 2.2 GiB available at idle; 3.9 GiB `/swapfile`, unused.
- Root filesystem: `/dev/sda5`, ext4, 232.6 GiB. EFI system partition `sda1` 100 MiB. Windows partitions `sda3`/`sda4` retained.
- Disk: 465.8 GiB internal HDD.
- Graphics: Intel Atom Z36xxx/Z37xxx integrated graphics.
- Audio: Intel HDA with Realtek ALC269VC analogue codec; HDMI audio device also present.
- Network: Realtek RTL8111/8168/8411 Ethernet and RTL8188EE wireless.

## Display and input

- Panel: eDP-1, native and current mode 1600×900 at 59.97 Hz.
- Keyboard: INSTANT USB Keyboard.
- Pointer: Microsoft Basic Optical Mouse v2.0.
- Camera: Syntek Lenovo EasyCamera.
- Card reader: Realtek RTS5129.
- USB hub: Genesys Logic.

## Storage health

`smartctl -H /dev/sda` reported **PASSED**. Reallocated sectors 0, reported uncorrectable 0, command timeouts 0, runtime bad blocks 0. Power-on hours 30,223 and 1,820 power cycles. The drive reports a marginal airflow-temperature attribute (44 °C maximum observed in that attribute); CPU/ACPI sensors were 54–59 °C at idle. This is a used HDD, so keep the verified recovery kit and expect slower boot than an SSD.

## Accounts and recovery

- Everyday account `jono` is unprivileged.
- Separate administrator `beatboxadmin` is present in `sudo`/`adm`; sudo access was verified.
- EFI/Windows loader backup, GRUB backups and original hostname/hosts copies exist under `/var/lib/jonos-beatbox/`.

## Commands used

`lscpu`, `free -h`, `swapon --show`, `lsblk`, `lspci`, `uname -r`, `findmnt`, `xrandr`, `aplay -l`, `xinput`, `lsusb`, `smartctl -H/-A`, `sensors`, `id`, and `getent group sudo`.
