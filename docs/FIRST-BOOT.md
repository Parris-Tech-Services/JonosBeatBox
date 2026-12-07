# C260 disk identification and first boot

Task 1 — documented safety procedure; actual identification and physical boot remain unverified.

DeepSeek reported writing 3,033,710,592 bytes of a Mint ISO to an external drive formerly labelled PARRIS. The report is not independent verification. A raw hybrid ISO is **installation media**, not an installed persistent Mint system. Do not assume a drive with the ISO is the intended OS destination. An ISO on the only HDD is not a normal installed system; use separate installation media and destination storage. Never overwrite the live installation source.

Before any installer erase/partition action:

1. Identify the external installation-media drive and the intended Lenovo destination HDD independently by model, capacity, connection type and physical label. Compare serial numbers locally only. Do not post them to the public repository.
2. Confirm that anything important on the destination is backed up; stop if the source and destination cannot be distinguished.
3. On the live Mint desktop, run the read-only commands below and inspect Mint Disks. Device names can change between boots.
4. Confirm the installer identifies the destination you actually intend. If only one storage device is present or anything is ambiguous, stop; do not erase.
5. After installation, shut down, disconnect the installation medium when instructed, and cold boot the Lenovo. Verify that the root filesystem is on the intended disk, not the live ISO.
6. Only then run the BeatBox setup from a separate Mint administrator account. The BeatBox installer never formats or partitions disks.

```bash
lsblk -o NAME,PATH,SIZE,TYPE,ROTA,TRAN,MODEL,RM
findmnt -no SOURCE,FSTYPE,TARGET /
```

Locally, Mint Disks can display serial numbers and SMART data; do not share these identifiers. Once installed, run `bash diagnose-linux.sh` from the repository for the redacted hardware inventory.

## Evidence checklist

- [ ] Installation medium identified by physical device.
- [ ] Destination HDD independently identified and backup confirmed.
- [ ] Mint ISO checksum verified against its official source.
- [ ] Installer boots on the C260.
- [ ] Persistent Mint installation boots without installation medium.
- [ ] Root filesystem and storage match the intended destination.
- [ ] Separate administrator account tested.
- [ ] SMART and hardware diagnostic report reviewed.
