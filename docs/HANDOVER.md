# Jono’s BeatBox handover

Status: **gift-ready core pending physical acceptance; optional external-app catalogue is an in-progress extension.**

## What runs

- Linux Mint 22.3 Xfce on the C260, 1600×900.
- Kiosk: Xfce autostart → bounded supervisor → launcher → Firefox kiosk.
- Offline HTML app: Free Play, Drum Studio, Playground, Creature Quest, Beat Lab.
- App version **1.0.30**, stable sequence **36** (commit `d60bf24`).
- Launcher listens only on `127.0.0.1:8765` and serves only the three app pages plus `/assets/production-art/`.
- Stable updates use the immutable manifest and allowlisted HTML assets; OS/launcher changes are separate maintenance.

## Access for the owner

- Daily kiosk account: `jono` (autologin; no routine password needed).
- Owner administrator: `beatboxadmin` — password held by the owner in macOS Keychain as `jonos-beatbox-admin`.
- Break-glass administrator: `beatboxrecovery` — password held by the owner in Keychain as `jonos-beatbox-recovery`; use only if the normal admin path fails.
- `beatboxops` is a key-only automation administrator with passwordless sudo. **It is still enabled for development and must be removed/disabled before gifting.** Its private key is `~/.ssh/beatboxops_ed25519` on the development Mac.
- Rotation: `/usr/local/sbin/beatbox-rotate-admin-password` rotates `beatboxadmin` atomically, verifies the new hash, and restores the old hash on failure. See `docs/ACCESS-RECOVERY.md`.

## Recovery media

Two verified copies of the v1.0.30 source archive exist:

- Mac: `~/Documents/JonosBeatBox-Recovery/` and `.../second-copy/`
- Lenovo: `/var/lib/jonos-beatbox/recovery/`

Checksums are in `SHA256SUMS-1.0.30`. A **physical offline USB copy is still required** before handover; the archive must not be the only copy on the machine it is meant to recover.

## Physical acceptance still required

- Soft/normal/loud acoustic kick, tom, floor tom, snare, hi-hat, crash/ride; cross-stick remains unreliable.
- 60/90/120/160 BPM, fills, rolls, simultaneous hits, quiet periods.
- Speech, ambient noise, guide sounds and speaker feedback.
- 60-minute Flow soak and the agreed overall stability period.
- Frame interval/CPU/memory baseline on the C260.
- Native visual review, reduced motion, 200% zoom and keyboard-only pass.
- LightDM greeter visual check (autologin normally bypasses it).
- Lenovo firmware logo cannot be changed safely; use a physical decal if required.

## Before gifting

1. Complete the physical checks above.
2. Remove `beatboxops`, its NOPASSWD sudo rule and `~/.ssh/beatboxops_ed25519`; verify owner admin and recovery login still work.
3. Remove any test SSH keys and temporary files from the Lenovo and Mac.
4. Confirm the installed release, all three page hashes, autostart, mic, offline startup and recovery archive.
5. Record final evidence in the repository.


## Optional external-app catalogue — current handover state (13 Dec 2026)

This is **not gift-ready** and is deliberately outside the stable manifest. Core BeatBox works with it present; the catalogue fails closed.

### Source status

- Settings includes an accessible **Explore other drum apps** section.
- Source for the catalogue is `modules/external-apps.js`, inlined into `index.html` for the live page.
- Inventory is currently inlined in `index.html`: StickLab, BeatSense and DrumCraft are marked **installed locally · not verified**. All other entries remain unavailable.
- Buttons say **Open … (unverified)** and open only these three local tools. No remote URL, download or web search is involved.
- The catalogue auto-loads inventory and no longer uses a network API.

### Machine state (live Lenovo, not yet in `setup-linux.sh`)

- Apps: `/opt/jonos-beatbox/external-apps/{sticklab,beatsense,drumcraft}` (root-owned; DrumCraft is the built `dist`).
- Session runner: `/usr/local/libexec/jonos-beatbox/external-app-session.py`.
- Launcher `/opt/jonos-beatbox/launch.py` has extra local routes:
  - `GET /external-apps/open/<sticklab|beatsense|drumcraft>` — starts the session, records `/tmp/jonos-external-session.pid`.
  - `GET /external-apps/close` — terminates that recorded session.
- These launcher routes are **not reproduced in `setup-linux.sh`** yet. A reinstall would remove them while leaving the UI buttons present. Fix before any reinstall/update.
- The live `index.html` in release 36 has been modified directly and **no longer matches `release.json`**:
  - manifest index hash `649ef7a5…`
  - live index hash `94479ae9…`
  - stable release directory: `/opt/jonos-beatbox/managed/releases/36-d60bf24f78c855b7016e46dac9518d31dc61d855`
- Do not publish this as a verified stable release until a clean CI run and a new immutable release are built from the committed source.

### Security / correctness gaps

- The open/close routes are loopback-only but are unauthenticated GETs. They must be replaced by the reviewed token/operation broker before this is treated as production.
- Only one external session is allowed; a stale pid is cleared by the session on clean exit, but crash recovery is not fully supervised.
- Open does not yet perform the full microphone/audio handover contract. It calls `stopCapture()` before opening, but there is no broker-confirmed restore.
- Return is the app's fixed top-right button, with an Escape fallback. Automated click testing was unreliable; manually verify on the C260.
- StickLab has no full upstream licence file at the pinned revision; do not redistribute it as a packaged product without resolving that.
- DrumCraft Return and a real drum/lug reading remain unverified.
- BeatSense microphone tempo was measured on the C260 (120 BPM reference → avg 121.5); quiet/noisy input and tempo changes remain unverified.
- Native tools (Friture, CAVA, projectM, aubio, Pure Data, x42, fee[dB]ack, TapBeats) are **not installed**.

### Useful checks

```sh
curl -s http://127.0.0.1:8765/external-apps/open/sticklab -o /dev/null -w '%{http_code}\n'
cat /tmp/jonos-external-session.pid
curl -s http://127.0.0.1:8765/external-apps/close -o /dev/null -w '%{http_code}\n'
```

### Rollback

1. Restore the manifest-matching `index.html` from release 36 (`release.json` hash `649ef7a5…`) or rebuild stable from commit `d60bf24`.
2. Stop any external session and remove `/tmp/jonos-external-session.pid`.
3. Leave `/opt/jonos-beatbox/external-apps` and the session runner installed only if the next owner will finish the broker; otherwise remove them.
4. Re-run the full CI and stable publish workflow before calling the release verified.

### Immediate next steps for Codex/ChatGPT

1. Move the live launcher open/close routes into `setup-linux.sh` and add the reviewed token broker; do not keep unauthenticated GET controls.
2. Implement broker-confirmed pause/restore and process supervision with crash/timeout recovery.
3. Resolve StickLab licence; test StickLab Listen Mode and DrumCraft real-drum/Return on the C260.
4. Rebuild and publish a new immutable stable release from committed source; current release 36 no longer matches its manifest.
5. Keep optional apps non-P0 and clearly labelled until these gates pass.
