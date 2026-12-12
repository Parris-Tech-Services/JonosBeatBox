# Recovery checklist — Jono's BeatBox on the Lenovo C260

**Task 18.** What to do when something is broken, in increasing order of severity.
Everything here is manual and confirmed step by step: **no script in this repository
partitions, formats or writes a block device automatically.**

## Keep these two things

1. **The offline bundle** — `jonos-beatbox-offline-<sha>.tar.gz`, built with
   `bash tools/make-offline-bundle.sh`. It contains the entire application plus a
   `SHA256SUMS` manifest, so it works with no internet and proves its own integrity.
2. **The Mint installation media** — the 120 GB drive written on 2026-12-07. Keep it
   as-is (it is read-only ISO9660) until the gift is handed over.

## Safer tracked-source recovery kit

From a reviewed checkout, run `python3 tools/recovery-kit.py build FULL_COMMIT_SHA /path/to/beatbox-recovery.tar.gz`. Record the printed SHA-256 separately. The archive contains only allowlisted tracked regular files from the immutable commit, not untracked files or local browser data. Review the selected commit for secrets first. Verify the archive before extracting: `python3 tools/recovery-kit.py verify /path/to/beatbox-recovery.tar.gz`. This is a source recovery package, not a full OS backup. Keep a private backup of the actual device settings/profile separately. If the managed automatic updater is installed, use its documented rollback first; do not overwrite the managed application symlinks by rerunning the older installer without reconciliation.

## Level 1 — BeatBox won't start, but Mint boots

Symptoms: black screen after login, BeatBox closes immediately, or the desktop appears
without the app.

```bash
# 1. Is the app still installed?
ls -la /opt/jonos-beatbox/

# 2. Does the launcher fail, and why?
python3 /opt/jonos-beatbox/launch.py --windowed

# 3. Is another copy already holding the port?
ss -ltnp | grep 8765
```

Then reinstall only the app — **this touches no disks and does not remove Mint**:

```bash
tar -xzf jonos-beatbox-offline-*.tar.gz
bash bundle/install-offline.sh --verify-only     # proves the bundle is intact
bash bundle/install-offline.sh                   # reinstalls over the top
```

`install-offline.sh` verifies every file against `SHA256SUMS` and refuses to install
from a damaged copy.

## Level 2 — settings or account trouble

| Symptom | Fix |
| --- | --- |
| Preferences reset | Close BeatBox, privately back up the dedicated browser profile, then use the app's reset or temporarily rename the profile; keep the original for recovery. |
| Jono's account broken | Retain the existing account and home directory. Diagnose from the separate administrator account; back up personal data before attempting repairs. Never delete a home directory as routine troubleshooting. |
| Microphone prompt keeps returning | The prompt is remembered per browser profile; if the profile was deleted, open BeatBox and click **Start microphone** once |
| Auto-login stuck on Jono | As administrator: `sudo rm /etc/lightdm/lightdm.conf.d/90-jonos-beatbox.conf`, then reboot |

## Level 3 — Mint boots but the desktop is unusable

Log in as the administrator on a text console (`Ctrl+Alt+F2`), then reinstall the
desktop packages from the install media or a working network:

```bash
sudo apt-get install --reinstall mint-meta-xfce
sudo systemctl restart lightdm
```

If the account itself is the problem, create a fresh administrator and copy data across
rather than fighting a broken profile.

## Level 4 — the machine won't boot at all

1. Boot the C260 from the Mint installation media again (F12 at power-on).
2. **Do not** choose "Erase disk" unless you intend to lose everything. Use it only after
   confirming the destination disk by **model, serial and size** — see
   [INSTALL-MEDIA-VS-TARGET.md](INSTALL-MEDIA-VS-TARGET.md).
3. If the machine will not boot *after* a clean install, suspect the hardware (run the
   storage checks in [ACCEPTANCE-REPORT.md](ACCEPTANCE-REPORT.md), section 3).

## Sign-off checklist

- [ ] Offline bundle built and its SHA-256 recorded
- [ ] Bundle copied somewhere other than the C260 (another computer or a USB stick)
- [ ] Mint installation media kept, not reused or erased
- [ ] Administrator password known and stored safely away from the machine
- [ ] Jono's account confirmed **not** in the `sudo` group
- [ ] One successful test of `install-offline.sh --verify-only` on the C260
- [ ] Recovery steps above read once end-to-end before handover
