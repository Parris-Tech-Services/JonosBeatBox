# BeatBox recovery — parent / administrator checklist

Tasks 18, 135 and 136. Updated 13 December 2026. Keep Mint, Windows, the administrator account, the everyday BeatBox account and all local creative work intact. Do not treat a disk reformat or OS reinstall as routine app troubleshooting.

## Keep three independent recovery items

1. A **verified source recovery archive**, built from a reviewed immutable commit (instructions below). Keep a second copy away from the Lenovo.
2. The original Mint recovery media; label it and do not repurpose it or overwrite it.
3. A **private backup of the dedicated Firefox profile and installed-device configuration**, taken while BeatBox and its browser are closed. This contains local preferences, permissions and progress. Keep it access-controlled/encrypted, not in Git. Keep the administrator recovery credentials separately in a password manager.

A source archive is not a full OS image and does not contain local progress, personal presets, credentials or browser state. A source commit may contain a historical stable manifest; do not infer that its application files are the currently installed version.

## Create and verify an offline source recovery archive

Use a reviewed local Git checkout on a trusted computer. Choose the actual known-good release commit after checking device status and the current stable manifest. Review tracked files for personal data and provenance first. Run the current recovery tool from the checkout; placeholders below must be replaced with the actual values.

```sh
python3 tools/test-recovery-kit.py
python3 tools/recovery-kit.py build FULL_COMMIT_SHA beatbox-recovery.tar.gz
```

Record the full commit and printed archive SHA-256 separately (for example in a private password manager note). Copy the archive to separate storage and verify that copy:

```sh
python3 tools/recovery-kit.py verify beatbox-recovery.tar.gz --expected-commit FULL_COMMIT_SHA --expected-sha256 ARCHIVE_SHA256
```

**Verify before extracting.** A matching external checksum establishes identity relative to the separately trusted checksum; it is not a signature or a guarantee of safe code. The verifier checks archive members and metadata without writing files. Only extract a trusted, verified archive into a new empty directory as an ordinary user. Never extract an unknown archive as root or over a working installation. The archive includes an installer checksum manifest, but that is not permission to run the installer.

The upgraded recovery tool uses deterministic tar/gzip metadata (identical output for the same commit in the tested environment), records file modes in schema 2, rejects unsafe paths, special files, duplicate keys and unexpected hashes, and still accepts complete schema-1 archives. Older incomplete archives lacking all three app pages or required installer payloads are rejected. Rebuild older backups rather than assuming they are installable. It intentionally excludes untracked files; filename filtering cannot detect every secret in tracked source.

## Level 1 — application is slow, frozen or not opening

- Stop playing and try the normal Stop/Exit action. If audio is running, stop it before closing. Try the desktop BeatBox shortcut once.
- If the app won't open, use the administrator account to inspect service status and logs. Avoid repeatedly rebooting or starting multiple Firefox instances.
- If the normal launcher is closed, the following diagnostic checks can be run as the everyday user:
  ```sh
  ls -ld /opt/jonos-beatbox
  ss -ltn | grep 8765
  ```
  Port 8765 occupied does not prove the process is safe to kill. If no BeatBox instance is running, a windowed launch may show useful errors: `python3 /opt/jonos-beatbox/launch.py --windowed`.
- Preserve the current browser profile and app files. Do not clear all Firefox data or delete the profile as a first step.

## Level 2 — a recent app update caused a problem

If the version chooser is installed, a parent can select a previously verified retained release and explicitly pin it; refresh only after stopping play. Follow latest resumes the update channel when ready. For older releases without a picker, use the permanent desktop chooser if installed.

If the updater is installed but the UI is unavailable, an administrator can inspect (read-only):
```sh
sudo -u beatbox-update python3 /usr/local/libexec/jonos-beatbox/auto-update.py status
systemctl list-timers jonos-beatbox-update.timer
journalctl -u jonos-beatbox-update.service -n 50 --no-pager
```
Keep logs local and redact before sharing. Use the documented verified rollback workflow in [AUTO-UPDATE.md](AUTO-UPDATE.md) or [VERSION-SWITCH.md](VERSION-SWITCH.md) appropriate to the actual installed version. Preserve the anti-downgrade floor and local settings. A published manifest, a downloaded release and the version visible in a running browser can differ.

**Never run the legacy setup or offline installer over a managed updater installation without reconciliation.** It can conflict with managed release symlinks. For an unmanaged installation only, a reviewed legacy bundle may be checked with the externally trusted archive hash, safe extraction into an empty directory and then `bash bundle/install-offline.sh --verify-only`. Actual installation is a separate administrator-approved maintenance step after a private backup.

## Level 3 — microphone, settings or account trouble

- Silence registering as hits: mute guide sounds, stop playing, check selected input, sensitivity and clipping in the Sound Desk, then recalibrate in a quiet room. Do not maximise capture gain or boost. Test a few gentle hits. Keep digital signal readings distinct from calibrated acoustic volume.
- Microphone permission denied: check the dedicated Firefox profile and allow only the BeatBox loopback origin if appropriate. Never grant global microphone access. Use demo/pads or keyboard while troubleshooting. If the input disappears, stop and reconnect it, then choose the device again.
- Lost settings: first check that the same dedicated Firefox profile and loopback origin are being used. Close the browser before backing up the profile at `~/.local/share/jonos-beatbox/firefox` under the everyday user. Preserve original and backup copies. Verify restore on a disposable copy before changing the real profile.
- Autologin/account trouble: use existing administrator recovery. Do not delete accounts or home directories. Before changing LightDM settings, save the exact prior configuration, arrange a maintenance window and have a tested login/rollback path. Consult the physical owner.

## Level 4 — Linux desktop or boot failure

Do not force shutdown repeatedly. If Mint reaches a login but not a desktop, use the existing administrator recovery route or text console with guidance. Check logs and disk health before reinstalling anything. Restarting LightDM can terminate active sessions, so it requires a deliberate maintenance decision after saving work.

If the machine will not boot, keep the existing disks and boot configuration unchanged. Use the preserved Mint media for read-only diagnosis with the physical owner. Do not select Erase disk or change partitions. Follow [INSTALL-MEDIA-VS-TARGET.md](INSTALL-MEDIA-VS-TARGET.md) and obtain separate explicit authorisation for any destructive repair.

## Handover sign-off

- [ ] Actual known-good source commit and installed version recorded
- [ ] Full source archive built from reviewed commit, hash recorded independently
- [ ] Second copy verified on a separate device
- [ ] Private local profile/configuration backup taken with browser closed; recovery tested safely
- [ ] Mint media retained and working administrator access verified
- [ ] Everyday account confirmed unprivileged
- [ ] Actual rollback, offline restart and physical acceptance recorded by release owner

## Software evidence (13 December)

Recovery implementation commits `3bf55ea`, `2a155bc` and test commits `1e32354`, `eeea788`: **16/16 native Python tests passed** in a temporary Git repository on Linux. Exact committed blobs matched the native tested files: tool 5333cf81a57111506c3f8fd47d1c6f5aac65bdf1, test 2b2fc140b683e12abc6b1c549c87fd358ddda85d. Includes reproducible bytes, trusted hash and commit matching, untracked/modified file exclusion, no overwrite, non-commit rejection, traversal, symlinks, privileged and changed modes, altered bytes, duplicate manifest keys, missing metadata complete legacy-schema compatibility, and missing installer payload refusal. The prior allowlist omitted audio-setup.sh, beatbox-x-bg.sh and splash.py despite their being required by setup-linux.sh. These, the wallpaper and preflight/verify scripts are now required. The legacy install-offline.sh accepts absent checksums and can unpack before checking; do not use it with unverified archives or URLs. Use the independent recovery verification first. No physical Lenovo changes, archive copy, full canonical archive or actual restore claimed. Task 136 remains partial until a real release archive and separate verified copy exist.
