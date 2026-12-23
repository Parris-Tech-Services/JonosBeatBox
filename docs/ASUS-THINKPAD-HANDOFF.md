# ASUS and ThinkPad commissioning handoff — 24 December 2026

## Preserved on main

- PR [30](https://github.com/Parris-Tech-Services/JonosBeatBox/pull/30), merge 8481fbf: Windows-preserving USB commissioning helper and tests. Prior full CI 51324979012 and ASUS CI 51324979009 passed.
- Free Play: 0.1–4 sensitivity, up/down, R, accessible status toast, persisted profile. Standard noise rejection remains default; Responsive reproduces the successful ASUS local detector settings without forcing the noisy ThinkPad to use them. No permanent changes to OS audio volume are part of application updates.
- Creature Quest: sixteen original family motifs, rests, guided scoring, companion learning, deterministic wild starter encounters, habitat selection and persistent friendship in the existing creature save. The shared Flow path alone awards XP. No additional XP for a friendship, count-in, duplicate or rest. Existing arcade, eight-beat practice, evolution, 40 forms and five habitats retained. Native acceptance 51456674765 and full checks 51456674725 completed successfully.
- `tools/portable-beatbox-demo.py`: install/run an isolated user-only offline copy from a reviewed local checkout or USB. No VM, administrator privileges, shutdown endpoint, global microphone permission, boot changes or autostart. For normal desktop use, install with `python3 tools/portable-beatbox-demo.py install --source .`; launch from the desktop shortcut. Existing demo saves/profile preserved. Close the demo before updating. Verify audio permission and response before going offline.
- `tools/asus-maintenance-candidate.py`: produces a separate hash-manifested staging directory, e.g. `python3 tools/asus-maintenance-candidate.py --output /tmp/beatbox-maintenance-review`. It DOES NOT apply changes. Stages full original boot art, theme progress config with exact delimiter formatting, screen-sized gradient splash, wallpaper retry, taskbar auto-hide and optional panel-autostart override, dedicated profile branding and homepage, LightDM and GRUB fragments, independent loopback service and a shutdown UI using per-process secret, exact origin/host, fixed logind action and explicit confirmation. The proposed server does not grant Polkit privileges. It is a legacy sequence-36 maintenance candidate, NOT a replacement for the secure external-app/update broker on newer launchers. Do not apply the service or overwrite an installed app until release owner reviews compatibility, backup/rollback and permissions. Test shutdown only on the appliance, after checking unsaved work/other sessions.

## Prior physical session evidence (reported by operator, not re-run remotely)

| Change | Evidence / outstanding |
| --- | --- |
| ASUS Mint dual boot | Linux installation, Windows EFI entry and GRUB syntax confirmed. Actual Windows boot not tested. Do not touch partition layout. |
| Auto-login | Effective LightDM account corrected from admin to dedicated account; main lightdm.conf overrides drop-in. Check lightdm --show-config before reboot. |
| Boot theme | Original wallpaper and progress bars visually confirmed; configparser spaces around equals initially caused missing Plymouth module, removed and initramfs rebuilt. |
| Desktop loading | Original wallpaper and Firefox background observed; continuous gradient left-to-right bar preferred. The exact final timing and panel-free boot still need a cold boot check. |
| Brightness | Backlight measured 196/937 (~21%); proposed 60% setting not verified persistent. Keep current comfort and investigate XFCE/systemd backlight rather than force brightness. |
| Microphone | OS capture measured nonzero, Firefox active; local detector change made claps respond. ThinkPad noisy/clipping condition separate; verify quiet vs noisy modes at each device; no claim of full-kit classification. |
| Homepage / server | Independent local server enabled and HTTP checked; both dedicated and normal Firefox profiles configured locally. Reopening after cold boot requires final confirmation. |
| Panel | Panel restart error because it was stopped; do not restart an absent D-Bus service. Apply user-only auto-hide, saved-session policy and/or explicit panel override after review. Admin desktop unchanged. |
| Shutdown | Operator reported button worked. Earlier local Polkit rule was broader than desired (including multiple sessions); do not redistribute it. Staged replacement respects existing logind authorization, may decline shutdown when another user is logged in. Actual candidate policy/physical shutdown not verified. |
| ThinkPad | Portable demo opened and responded; unrelated broken personal autostart disabled separately, not included in this public repository. New source-based demo still needs local reinstall/test. |

No private hardware identifiers, local IP addresses, personal logs, credentials or profiles committed.

## Acceptance / release separation

Run `node tools/test-dec24-improvements.cjs`, the dedicated CI with Chromium and Firefox and `python3 tools/test-portable-beatbox-demo.py`. All hardware maintenance is separate from the three-file stable app updater. Stable sequence 36 remains unchanged; release owner must review main, publish immutable hashes, confirm actual device adoption. Before installing a new stable payload on the locally patched ASUS, back up the working local files and reconcile shutdown button/server, profile and acoustic settings so the update does not silently remove them. Do not substitute a new global launcher or broad microphone/power policy. No device access or new physical deployment was available in this turn.

Final maintenance candidate CI [51457488838](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/51457488838) completed successfully: deterministic app checks, six native Python demo/staging/loopback shutdown-policy tests (simulated power action only), and both browser engines. Staged maintenance and portable source are verified in software; actual new hardware installation and permission compatibility remain unverified.
