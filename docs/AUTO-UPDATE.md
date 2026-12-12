# Automatic BeatBox app updates — owner directive, 12 December 2026

**Status: implemented and locally tested; Lenovo installation and first stable release pending.**

The owner explicitly authorises unattended installation of tested BeatBox application releases. No unattended OS changes, new administrator access or downloaded privileged scripts are authorised. All AI agents must follow AGENTS.md and push their improvements, tests and integration evidence to the canonical repo.

## Architecture
- Stable channel: `updates/stable.json` on main. Sequence 0 is inactive. An increasing sequence points at an immutable Git commit with a SHA-256 and exact byte size for each allowed app file.
- Publisher: `tools/publish-update.py`. Generates a manifest only from a clean checkout and a commit already on origin/main. Review, then commit/push the manifest. See updates/README.md.
- Pull updater: `tools/auto-update.py`. Fixed HTTPS origin, no redirect/proxy, bounded manifest and asset downloads, strict filename allowlist, no shell commands, data-only updates. Runs as a separate non-login, non-admin user `beatbox-update`. No credentials needed on the public repo.
- Application files are stored in `/opt/jonos-beatbox/managed/releases`; a single atomic current symlink selects both HTML files. The initial working local app is copied into a checksummed baseline. The existing launcher and desktop settings are not automatically modified.
- Installer: `tools/install-auto-update.sh --enable` run once from a reviewed local checkout as administrator. It enables a systemd timer checking approximately every five minutes; systemd restricts writes to the managed directory. A failed network request or hash check leaves current unchanged.
- Rollback verifies the old files, atomically selects them and preserves the highest seen sequence so a rejected release is not immediately reapplied. A newer sequence can still arrive.
- Browser session is not forcibly restarted; new bytes are served on refresh/navigation or next launch. Do not interrupt a child mid-practice. A local update-ready indicator and safe refresh UI can be added under the app:index lease. A manifest update does not itself prove adoption or runtime health.

## One-time physical deployment — DeepSeek (physical owner)

1. Claim any installer/launcher resources needed. Preserve current app, audio work, all existing modes, local Firefox preferences, Windows, boot configuration and recovery.
2. Integrate the Drum Studio and newer worlds into the actual app. The existing localhost server must allow precisely /, /index.html and /drum-tutor.html (GET and HEAD); retain its restrictive CSP and localhost-only binding. Install and test both HTML pages. The updater currently handles exactly those two self-contained pages; add further assets only with coordinated manifest/launcher/updater tests. Do not publish an old prototype over the live app.
3. Close BeatBox at an appropriate maintenance point, then run from the reviewed canonical repo checkout:
   ```bash
   python3 tests/test-auto-update.py
   sudo bash tools/install-auto-update.sh --enable
   sudo systemctl start jonos-beatbox-update.service
   sudo systemctl list-timers jonos-beatbox-update.timer
   sudo -u beatbox-update python3 /usr/local/libexec/jonos-beatbox/auto-update.py status
   ```
   With the inactive channel, this should leave sequence 0 intact. Verify both served pages and microphone behaviour, timer survives a reboot and account is unprivileged. Do not run the legacy setup installer over the managed symlinks without reconciling it first.
4. Publish an integrated verified release using the manifest generator and stable channel instructions. Verify service journal, status, served bytes/hashes and application UI on next launch. Test rollback and confirm the rejected sequence cannot reinstall. Publish a higher sequence of the repaired release when ready.
5. Record the evidence in the canonical backlog and release report. Do not report physical completion until actual device adoption is observed.

## Maintenance
- Status: `sudo -u beatbox-update python3 /usr/local/libexec/jonos-beatbox/auto-update.py status`
- Check now: `sudo systemctl start jonos-beatbox-update.service`
- Logs: `journalctl -u jonos-beatbox-update.service -n 50 --no-pager`
- Pause: `sudo systemctl disable --now jonos-beatbox-update.timer`
- Rollback: `sudo -u beatbox-update python3 /usr/local/libexec/jonos-beatbox/auto-update.py rollback`, then reopen BeatBox.
- Resume: `sudo systemctl enable --now jonos-beatbox-update.timer`
- Retain local baseline and verified prior releases. Review old releases periodically for disk space. Do not automatically delete the rollback baseline.

## Evidence and limitations
- Publisher core: 9/9 local validation checks, exact Git blob ea8a199af7b7443eaf5854890a7e588607fcf634.
- Updater: 12/12 Python fixture tests in temporary directories, exact Git blob ec65863a1cd03d6995ede2eafc9801ddec373fea. Tests: inactive channel, atomic activation, interrupted download/activation, corrupt bytes, wrong hash, invalid paths/commit/HTML/size, duplicate version, rollback and rejected version suppression, tampered rollback refusal. Test file blob 37561651fba3d369415bfe8cecea69716fd75fc1.
- Installer/timer source committed; not executed on Mint or this container's systemd. Network transport is not exercised by the fixture (GitHub DNS unavailable in test container). No browser adoption, hardware acceptance, or first stable app publication has been verified. No independent signature: the HTTPS endpoint and trusted repository publishers are the trust boundary. Hashes alone cannot defend against a compromised repository maintainer; protect publishing access.
- Canonical tasks 15/127 remain PARTIAL. Physical owner must verify install, live polling, rollback and new app launch.
