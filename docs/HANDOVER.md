# Jono’s BeatBox handover

Status: **gift-ready pending physical acceptance** on the Lenovo C260.

## What runs

- Linux Mint 22.3 Xfce on the C260, 1600×900.
- Kiosk: Xfce autostart → bounded supervisor → launcher → Firefox kiosk.
- Offline HTML app: Free Play, Drum Studio, Playground, Creature Quest, Beat Lab.
- App version **1.0.30**, stable sequence **33** (commit `8f5d135`).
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
