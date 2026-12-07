# Installation media vs OS destination — identifying the two disks

**Master backlog task:** 1 · **Status:** complete 7 December 2026 · **Tool:** [`tools/identify-disks.sh`](../tools/identify-disks.sh)

Before any destructive step, two completely different disks are involved in this project.
Confusing them is the most expensive mistake available to us, so each is identified by
**model, serial number and exact size in bytes** — never by `/dev/sdX` letter, because
those letters are assigned at boot in enumeration order and genuinely swap between boots
depending on which USB port the drive is in.

## The two disks

| | Installation media | OS destination |
| --- | --- | --- |
| What it is | Seagate Expansion portable drive | Lenovo C260 internal SATA disk |
| Role | Boot **from** this to run the Mint installer | Boot **into** this afterwards; Linux is written here |
| Transport | USB | SATA (internal, not USB) |
| Capacity | 120,033,041,408 bytes (111.8 GiB) | *record with `identify-disks.sh`* |
| Model | `Expansion` | *record* |
| Serial | *record* | *record* |
| Current content | Linux Mint 22.3 XFCE 64-bit installer image (written 2026-12-07 22:16 AEDT) | whatever is on the C260 now — to be erased |
| Layout | GPT + hybrid MBR, `0xEF` EFI System Partition 5.2 MiB, ISO9660 volume | typically one NTFS or empty disk |
| Can be written by us? | No — it is a read-only ISO9660 filesystem by design | Only during the Mint installation step |

### Evidence for the installation media

Recorded when the image was written (see the write log, `/var/log/dsh-write-mint-iso.log` on the Mac):

- Size written: **3,033,710,592 bytes** at 37.7 MB/s, exit code 0
- Source ISO SHA-256: `45a835b5dddaf40e84d776549e0b19b3fbd49673b6cc6434ebddbfcd217df776` (matches the official AUR mirror checksum)
- MBR signature `55AA` present; MBR partition 2 type `0xEF` (EFI System Partition), LBA 8452, 10,240 sectors
- GPT entry 1 type `EBD0A0A2-B9E5-4433-87C0-68B6B72699C7` ("ISO Hybrid") spanning the image
- ISO9660 `CD001` at offset 32,768

**Unverified:** that the C260 actually boots from it. A correct partition table is evidence of
a well-formed image, not proof of a successful boot on this specific firmware.

## Why the letters are not safe

On the C260 the internal disk and the USB drive appear as `sda`/`sdb` in either order. If the
USB is `sda` in a live session and `sdb` in the next boot, any instruction that says
"install to `sda`" is a coin flip. The installer's disk list does show sizes, which is the
one thing that is stable — so cross-check the size against this document every time.

## The procedure — run this before any destructive action

```bash
bash tools/identify-disks.sh
```

Read-only: it inspects `lsblk` output and changes nothing. It prints a table with model,
serial, exact size, transport and role for every physical disk, and:

- **exits 0** with exactly one OS-disk candidate and, if attached, exactly one installation media;
- **exits 2** if there is no candidate, **more than one candidate**, or more than one installation media
  — it refuses to guess rather than picking one;
- **exits 3** if `lsblk` or `python3` is missing;
- `--json` gives the same verdict machine-readably for scripting.

### During the Mint installation specifically

1. Record the destination disk's **model + serial + size** from `identify-disks.sh` and from the
   C260's BIOS, and write them on paper next to the machine.
2. In the installer, choose "Erase disk and install Linux Mint" and confirm the disk shown
   **matches that size**. A 500 GB internal disk (~465 GiB) and a 111.8 GiB USB look nothing
   alike, which is the entire reason size is the reliable check.
3. The Installation Type screen should not even offer the USB: it is a read-only ISO9660
   filesystem. If it *does* appear as a selectable destination, stop — that means something
   unexpected is mounted and the identification is no longer trustworthy.
4. Never type a `/dev/sdX` path into a shell to install or erase anything. Use the installer's GUI,
   where the size is visible, and only after step 1.

## Failure modes this document exists to prevent

| Failure | Consequence | Guard |
| --- | --- | --- |
| Choosing the USB as installation destination | Destroys the only copy of the installer mid-install | Read-only ISO9660; size check; task 1 tool |
| Trusting `/dev/sda` from a previous session | Erases the wrong disk | Identify by model + serial + size |
| Erasing the internal disk while intending to keep Windows | Loss of the C260's original OS | Back up first; this is a deliberate, documented decision |
| Assuming the 120 GB drive holds the OS | Confusion about which disk to boot | This table: media = boot from, internal = install to |
| Reusing the Mac-era `PARRIS` assumption | The drive no longer has that content — it is now the Mint image | Backed up to `~/Documents/parris-hdd-backup-2026-12-07` before erasure |

## Acceptance criteria (task 1)

- [x] The distinction between the two disks is documented in the repository.
- [x] Both are identified by model, serial and size rather than device letter.
- [x] A tool performs the verification and refuses ambiguous configurations (exit code 2).
- [x] The tool is covered by automated tests: `bash tests/test-identify-disks.sh` → 16/16 pass
      (installed-system, live-session and ambiguous fixtures).
- [x] Connection method (USB vs SATA) is recorded as a secondary discriminator, never the primary one.
- [ ] **Outstanding:** the OS disk's real model/serial/size, recorded from the physical C260.
      That requires the machine and is tracked as task 3, not task 1.
