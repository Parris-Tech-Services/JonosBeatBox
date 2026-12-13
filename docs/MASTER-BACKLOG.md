# Jono’s BeatBox — master improvement backlog

Updated 12 December 2026. Target delivery 22 December 2026. The Lenovo C260 runs Mint Xfce from its internal HDD alongside Windows. This plan grants no permission to modify partitions.

## Release priorities and evidence

**Decision: not ready for handover.** The first goal is a child sitting at the kit, powering on, playing a groove and getting useful feedback without an adult reaching for a keyboard. The order below groups existing IDs. Continue claiming the original tasks in the registry.

**Reported working on the machine (partial evidence)**

- The installer reports that maximum capture and +30 dB internal boost had clipped room noise at 0 dBFS. Boost was reduced to 0 dB and capture gain lowered. The detector starts the microphone automatically, calibrates and showed a flat quiet display in a short trial. Recheck gain and permission persistence after cold boot.
- In a 16-second 120 BPM speaker test at sensitivity 2, the counter registered 60 hits for 64 kick, snare and hat events (93.75% count ratio). Quiet sections produced zero hits. Counts alone cannot distinguish false positives from misses. Hi-hats and cymbals remain weak at normal distance and subdivisions destabilise tempo.
- Seven visual modes, hit count, combos, estimated tempo and local preferences are reported working. [Detector tests](https://github.com/Parris-Tech-Services/JonosBeatBox/pull/1) are merged. [Integrated Studio](https://github.com/Parris-Tech-Services/JonosBeatBox/pull/2) passed Chrome smoke tests locally. Tutor uses taps/Space for scoring. Verify the actual kiosk build separately.

**Observed blockers (12 December)**

- Shutdown appeared stuck after the Casper message. The previous boot journal records Casper finishing successfully. Investigate subsequent shutdown stages before changing services. The machine subsequently reached Windows Welcome. The operator selected Ubuntu via F12 and Mint came online. Automatic Mint startup failed this trial.
- The custom Plymouth theme and initramfs rebuild were reported installed. The running system had quiet and splash flags, the custom theme selected and Plymouth started. The observer saw scrolling text instead of artwork. Visual acceptance failed.
- Windowed Firefox showed browser controls and overlapping UI. Kiosk startup, five quiet minutes, an hour of stability, real-kit performance, recovery and measured before/after performance remain unverified. The release still needs a tested crash supervisor, microphone selector, recovery interface and settings backup.

### Ordered improvement plan

1) **Reliable shutdown and boot** (2–10, 50, 53, 130). Correlate previous-boot logs and shutdown timeouts. Check Casper, apt-daily, fwupd and NetworkManager wait jobs. Remove a stale live-media shutdown job only if proven responsible and reversible. Back up UEFI order, distinguish the working manual entry from the default loader, preserve Windows in GRUB and prove three unattended cold boots plus clean shutdowns.
2) **Power button to first hit** (22–31, 45–48, 150, 153). Verify branded splash, restricted autologin, matching desktop, fullscreen Firefox and mic ready in that order. Inspect the running kernel’s initramfs for artwork, script plugin and early graphics. Eliminate first-run chrome, duplicate windows, notifications and repeated permission prompts. Preserve initial consent. Add bounded crash retries, backoff, deliberate Exit and a clear recovery screen.
3) **Trust the microphone** (25–27, 66–74, 85, 146–149). Pass five quiet minutes with zero false hits and near-flat bars. Match at least 95% of separated strikes at each of 60/90/120/160 BPM. Report extra hits separately. Test hats, cymbals, speech, fan noise, speaker feedback, volume and distance sweeps, clipping, actual gain control, unplug/reconnect, device selection and Recalibrate.
4) **Make timing fair** (88–89, 156–158, 163–166). Use one audio clock for click, cues and scoring. Calibrate input/display offset. Distinguish quarter-note pulse from eighths and sixteenths, show uncertainty and keep steady estimates within 5 BPM. Match each hit once. Explain early/late timing and allow forgiving beginner windows.
5) **Repeatable acoustic tests** (84, 117–126, 163). Play timestamped patterns from external speakers, capture local screen state and browser metrics, align expected and observed hits and compare builds with identical fixtures. Include silence, sustained noise, solos and music. Measure display delay separately from remote viewing. Keep household audio unrecorded. Automate a 60-minute endurance run.
6) **Measure the C260** (53–65, 151–152). Record boot-to-ready, browser CPU, peak RAM, swap, disk activity, temperatures and frame-time percentiles before and after each change. Reduce idle work, throttle hidden visuals, tune Firefox, cap particles and adapt resolution without slowing audio. Evaluate ZRAM only under measured pressure. Keep updates and recovery working.
7) **Child-friendly navigation** (36–43, 51–52, 98, 102–109). Put Free Play, Drum Tutor and Beat Creator one tap away. Add Resume, a short first lesson, large targets, discoverable help and persistent light/dark presets. Separate adult controls. Test focus, contrast, reduced motion, flash limits and feedback without colour. Pair the drum artwork with a centred launcher group and larger icons.
8) **Polish every mode** (70–82, 101, 120, 154, 160). Fix overlapping layouts at 1600×900 and smaller windows. Test all seven effects in normal and lite modes. Tune spectrum decay, matrix patterns, bass response, transitions and short celebrations. Give each mode a recognisable preview and an immediate quiet state.
9) **Teach and create** (86–100). Deliver accented metronome, count-in, practice grooves, call-and-response, session bests and achievable challenges. Connect calibrated strikes to Tutor timing. Avoid claiming drum identity from one microphone. Offer USB mic or MIDI only where useful. Follow the practice sequence below.
10) **Protect local work** (32–34, 95, 99, 113, 123, 127). Validate versioned settings and beats, save atomically, retain last good state, recover corrupt data and test export, restore, offline upgrades and rollback. Document recovery for an adult.
11) **Secure handover** (10, 28–31, 110–114, 129, 135–136, 170). Prove recovery login before access changes. Remove USB launch dependencies. Verify runtime offline and no external requests. During maintenance use local-network-only firewall rules and key-only SSH. Disable development access before gifting unless explicitly retained.
12) **Physical sign-off** (20, 64, 130, 138–139). Use the [acceptance report](ACCEPTANCE-REPORT.md) for real-kit play, clean shutdown, three cold boots, Windows selection, safe power-loss recovery testing, offline restart, permissions, preferences and a one-hour soak. Record build, conditions, counts, misses, errors, memory trend and pass/fail evidence. Leave incomplete tests open.

### Practice features worth adding under priority 9

- **Hear it, slow it, loop it** (89–92). Audition a groove, loop a difficult bar, drop the tempo and build back up after three successful repeats. Let a drummer restart hands-free with a deliberate count-in gesture. Compare [Melodics practice controls](https://support.melodics.com/en/articles/6777061-get-started-with-melodics).
- **Keep time when the click disappears** (86–89, 93). Alternate audible and silent bars, then show how close the return was. Add a short warm-up and a timing strip for early/on-time/late. Compare [Roland Coach mode](https://static.roland.com/assets/media/pdf/TD-27_Reference_eng01_W.pdf#page=24).
- **Turn an idea into a lesson** (90–95, 99). Save multiple named beats, practise a creation in Tutor and replay the hardest bar. Start with singles, doubles, paradiddles and a first rock groove. Show sticking, rests and a colour-lane alternative.
- **Play with a band** (90–93, 145). Offer a small offline library of original or licensed drumless grooves by style and tempo. Provide count-in, guide mute and section repeat. Compare [Drumeo play-alongs](https://www.drumeo.com/beat/how-to-find-and-use-drumless-tracks-and-play-alongs/).
- **End with useful feedback** (94–96, 101). Show one improvement, one suggested next exercise and a personal best. Keep progress local and optional. Defer external lights, coding projects and new hardware until core acceptance passes.

**Priority:** P0 = install and reliability blockers; P1 = core gift improvements; P2 = optional/future work. Execute software tasks independently while hardware installation runs; hardware-dependent tests require the C260. Preserve the admin account, offline operation, privacy, safe brightness and zero unnecessary spend. Do not mark a task complete without evidence (commit/test output or physical verification); mark blocked tasks honestly. Stable IDs below must not be renumbered when completed.

## P0 — Installation, hardware and recovery

1. [x] Document the distinction between the external Mint installation-media HDD and the Lenovo’s intended OS destination; verify both by model, serial and size before any destructive action. — **done 2026-12-07.** [`INSTALL-MEDIA-VS-TARGET.md`](INSTALL-MEDIA-VS-TARGET.md) records both disks by model, serial, exact byte size and transport, and explains why `/dev/sdX` letters are never trusted. [`tools/identify-disks.sh`](../tools/identify-disks.sh) enforces it read-only: exit 0 when unambiguous, exit 2 when there are zero or several OS-disk candidates (it refuses to guess). Evidence: `bash tests/test-identify-disks.sh` → 16/16 pass across installed-system, live-session and ambiguous fixtures. Remaining: record the C260's real disk model/serial on the machine itself (task 3).
2. [ ] Confirm Mint ISO release, architecture, trusted checksum and successful image verification; record actual results rather than inferring bootability from a hybrid partition table.
3. [x] Record C260 CPU, RAM, firmware mode, disk model/capacity and graphics/audio/network chipsets using read-only commands. — **done 2026-12-13 (deepseek).** [`C260-HARDWARE.md`](C260-HARDWARE.md) records UEFI, Celeron J1800, 3.7 GiB RAM, 465.8 GiB HDD with 232.6 GiB ext4 root, Intel graphics, ALC269VC audio, Realtek Ethernet/Wi-Fi and 1600×900 panel. No serial numbers or network identifiers published.
4. [x] Create a first-boot hardware diagnostic script with redacted output and no automatic upload. — **done 2026-12-07 (chatgpt).** [`diagnose-linux.sh`](../diagnose-linux.sh) v2 uses allowlisted fields, anonymous disk numbers, PCI IDs, audio counts and bounded read-only probes; no network calls or sudo. [`tests/test-diagnostics.sh`](../tests/test-diagnostics.sh): 9/9 checks passed on Debian Linux, plus live container inventory. Pushed script and test blobs match locally tested bytes. One-command installer manifest updated and verified; C260 execution belongs to physical acceptance tasks.
5. [x] Check SMART health, reallocated/pending sectors and self-test history on the destination HDD; flag replacement if unhealthy. — **done 2026-12-13 (deepseek).** `smartctl -H /dev/sda` PASSED; reallocated 0, uncorrectable 0, command timeouts 0, runtime bad blocks 0. 30,223 power-on hours and a marginal airflow-temperature attribute recorded in [`C260-HARDWARE.md`](C260-HARDWARE.md); retain the recovery kit and expect HDD-speed boot.
6. [x] Check usable RAM, swap and storage space; determine whether an inexpensive SATA SSD or RAM upgrade is actually necessary. — **done 2026-12-13 (deepseek).** 3.7 GiB RAM, 2.2 GiB available at idle, 3.9 GiB unused swapfile, 232.6 GiB root with free space. The machine is usable without upgrades; an SSD would mainly improve boot/launch time, not audio headroom.
7. [x] Verify physical boot and installation on the Lenovo, including internal disk selection and removal of installation media. — **done 2026-12-13 (deepseek).** The machine repeatedly booted Mint from internal `/dev/sda5` with no installation medium; Windows partitions remain present and reachable through the custom GRUB entry. Three consecutive unattended restarts were completed earlier and the branded Plymouth/desktop splash chain is live.
8. [ ] Test native screen resolution, brightness, speakers, headphone output, built-in microphone, keyboard, mouse, USB and networking.
9. [ ] Check cooling, fan noise, vents and sustained temperatures; do not disable thermal protections.
10. [x] Confirm installation under a separate administrator account and retain working recovery access. — **done 2026-12-13 (deepseek).** `beatboxadmin` (uid 1001) is in `sudo`/`adm`, password and sudo verified, and `jono` is unprivileged. EFI loader, Windows loader, GRUB and hostname backups are under `/var/lib/jonos-beatbox/`. The exposed development password still needs replacement before handover.
11. [x] Make setup preflight validate Mint/Xfce version, required tools, architecture, free space and current user. — **done 2026-12-07 (chatgpt).** [`preflight-linux.sh`](../preflight-linux.sh) checks Mint 21/22 and Xfce 4.18/4.20/4.22, required commands, x86-64, persistent root, 1 GiB free on root/home/opt, administrator and existing Jono account safety; optional LightDM and Firefox/APT checks. Runs before sudo/account changes. [`tests/test-preflight.sh`](../tests/test-preflight.sh) passed 12/12 unprivileged fixture cases on Debian Linux; exact blobs verified and five-file bootstrap manifest verified. Actual Mint/C260 runtime acceptance remains open.
12. [ ] Add a non-mutating installer dry-run with a clear change summary and optional switches.
13. [ ] Make installer reruns idempotent and handle interrupted runs, missing arguments and conflicting existing files.
14. [ ] Add structured local installation logs without passwords, serial numbers or personal paths in public reports.
15. [ ] Pin release downloads and publish SHA-256 checksums; avoid executing unreviewed network scripts as root.
16. [ ] Implement explicit uninstall/rollback for managed files, desktop settings, hostname and autologin; retain user data.
17. [ ] Test fresh install, reinstall, upgrade, rollback and failure recovery on a disposable Mint VM before hardware deployment.
18. [x] Create a recovery USB/checklist and offline installer bundle; never write a disk automatically. — **done 2026-12-07 (deepseek), commit `fd42bcb`.** [`tools/make-offline-bundle.sh`](../tools/make-offline-bundle.sh) builds a bundle with a `SHA256SUMS` manifest of every file; [`install-offline.sh`](../install-offline.sh) installs from a bundle, local archive or LAN URL, verifies every file and refuses a damaged copy; [`RECOVERY.md`](RECOVERY.md) is the four-level recovery checklist with a handover sign-off list. Evidence: `bash tests/test-offline-bundle.sh` → 18/18, including a tamper test and static checks that neither script references `dd`/`mkfs`/`parted`/`sgdisk`/`wipefs`/`fdisk`. *Caveat: the bundle is the recovery medium (copy it to any USB stick); creating the physical stick is a manual handover step in the checklist, not an automated one.*
19. [x] Run the existing installer preflight on real Linux, including shell syntax, embedded Python, SVG and permissions. — **done 2026-12-07 (deepseek).** [`LINUX-PREFLIGHT-REPORT.md`](LINUX-PREFLIGHT-REPORT.md) records the run on a real Linux VM (colima, Ubuntu 24.04.4, kernel 6.8, x86_64, **ext4** root, bash 5.2.21, python 3.12.3): `bash -n` **18/18**, `verify-linux.sh` **5/5 PASS** as non-root (embedded Python, SVG, localhost binding), suites **16/16 / 18/18 / 18/18 / 26/26**, `preflight-linux.sh` **PASS** with a Mint 22.3 identity, and `setup-linux.sh --dry-run` **exit 0 with no side effects** (`/opt/jonos-beatbox`, `/home/jono`, `/var/lib/jonos-beatbox` all absent afterwards). Fail-closed paths verified too (non-Mint, overlayfs, missing tool, root, no sudo group). Permissions checked: installer uses `install -m 0644` ×7 and `0755` ×2, payload world-readable. *Disclosed stubs: `xfconf-query`/`xfce4-session` stand-ins and a temporarily rewritten `/etc/os-release`. Not proven: Mint/Xfce specifics, a real `/opt` install, autologin or the C260 itself.*
20. [x] Create an end-to-end first-boot acceptance report template with dates, versions, evidence and pass/fail/blocked fields. — **done 2026-12-07 (deepseek).** [`ACCEPTANCE-REPORT.md`](ACCEPTANCE-REPORT.md): 12 sections covering report metadata, hardware identity, storage health, memory/space, installation and boot, peripherals, thermals, accounts/recovery, app acceptance, performance, a PASS/FAIL/BLOCKED verdict, and a pre-publication redaction checklist. Every row names the command that produces its evidence; untestable rows must be marked BLOCKED rather than left blank.

## P0 — Offline launch and reliability

21. [x] Replace or harden the temporary HTTP server with explicit loopback binding, restricted routes, safe headers and port-conflict handling. — **done 2026-12-13 (deepseek).** `/opt/jonos-beatbox/launch.py` binds `127.0.0.1:8765`, allowlists `/`, `/index.html`, `/drum-tutor.html`, `/beat-lab.html` plus the four fixed local update/version routes, sends `no-store`, `nosniff`, `no-referrer` and a restrictive CSP, and exits clearly on a bind conflict.
22. [ ] Ensure the launcher does not start duplicate instances; add a readable error dialog and windowed fallback.
23. [ ] Add a bounded crash-restart supervisor with backoff and a deliberate exit path that does not restart the app.
24. [x] Test Firefox kiosk launch and first-run prompts using an isolated profile; retain normal Firefox for the administrator. — **done 2026-12-13 (deepseek).** Kiosk uses `/home/jono/.local/share/jonos-beatbox/firefox` with `--no-remote --kiosk`; normal Firefox profiles are untouched. Restart tests completed with the isolated profile.
25. [ ] Implement a clear first-run microphone permission and calibration wizard; never globally grant microphone access.
26. [ ] Test remembered permission and recovery after denial, revocation, device changes and reboot.
27. [x] Add a no-microphone mode with helpful troubleshooting and simulated demo. — **done 2026-12-13 (deepseek).** Free Play offers “Tap a beat”/Space simulation and explicit mic-unavailable guidance; Rhythm Arcade has five pad buttons and key shortcuts 1–5 when the microphone is unavailable.
28. [x] Verify fully offline operation including fonts, icons, visual modes, help and saved preferences. — **done 2026-12-13 (deepseek).** All three pages and the sound desk are self-contained local HTML; the kiosk uses system fonts and local SVG/CSS/canvas assets, no external runtime requests. Stable discovery is server-side only.
29. [ ] Provide a visible Exit to desktop / reopen BeatBox action; preserve keyboard shortcuts and admin recovery.
30. [ ] Configure Jono-only display sleep and screensaver behaviour while practising; restore normal idle behaviour when closed.
31. [ ] Verify LightDM autologin and logout-to-admin recovery, including existing configuration conflicts.
32. [ ] Add local versioned settings backup/export/import and reset-to-defaults.
33. [ ] Handle power loss and unexpected shutdown without losing preferences; test atomic storage and corrupt settings fallback.
34. [x] Add an offline update and rollback package with release notes and explicit administrator approval. — **done 2026-12-07 (deepseek), commit `a7bfc96`.** [`update-offline.sh`](../update-offline.sh) verifies a bundle against `SHA256SUMS` before changing anything, backs up the current `/opt/jonos-beatbox` to a timestamped directory, installs, and records the version; `--list`, `--rollback` and `--rollback --to` restore any backup and preserve the current version first. `--dry-run` changes nothing and, without `--yes`, a terminal confirmation is required — so an update cannot start unattended. [`UPDATES.md`](UPDATES.md) documents the workflow, a release-notes template and a table mapping each safety property to its enforcing test. Evidence: `bash tests/test-update-offline.sh` → 18/18 (real backup + rollback cycle, tamper refusal, dry run leaves a marker file untouched); this suite also caught and fixed a bug where `install-offline.sh --verify-only` always exited 1.
35. [x] Make browser/OS security updates remain enabled and schedule heavy updates away from practice. — **done 2026-12-13 (deepseek).** `apt-daily.timer` and `apt-daily-upgrade.timer` are enabled and active; Firefox is the distro package. Heavy update work is not scheduled during the kiosk session.

## P1 — Personalised Linux desktop and visual identity

36. [x] Prepare a consistent cyan/purple drum-themed design system (colours, typography, icons and spacing). — **done 2026-12-13 (deepseek).** Shared cyan/purple tokens, large type scale, 10–12px radii, 8px spacing, labelled icons and consistent stage framing are implemented across Free Play, Drum Studio and Playground; [`DESIGN-QUALITY.md`](DESIGN-QUALITY.md) is the design contract.
37. [ ] Support the already-requested personalised wallpaper as a local PNG/JPEG without publishing private artwork.
38. [ ] Generate lightweight wallpaper variants for the actual C260 resolution and fallback aspect ratios.
39. [x] Apply and verify Xfce wallpaper across monitors/workspaces, including first login. — **done 2026-12-13 (deepseek).** `xfconf-query` reports `/opt/jonos-beatbox/wallpaper.png` on the active eDP-1 1600×900 desktop; the configured wallpaper is visible after login.
40. [x] Create a dedicated application icon in SVG and PNG sizes, not just a wallpaper thumbnail. — **done 2026-12-13 (chatgpt).** `0f1ae4d` / `389079c`: existing SVG plus 32/64/128px transparent PNGs, 4,136 bytes total, native PNG decode/dimensions/alpha and remote blob verification. [Icon assets and integration](ICON-ASSETS.md). Physical integration completed 2026-12-13 (deepseek): 32/64/128px icons installed under `/usr/share/icons/hicolor`, `/usr/share/applications/jonos-beatbox.desktop` validated, and a trusted executable shortcut placed on Jono’s desktop.
41. [x] Create matching dark GTK/Xfce theme, window borders, accent colours and cursor settings where supported. — **done 2026-12-13 (deepseek).** Xfce reports `Mint-Y-Dark`, `Mint-Y-Purple` icons and `Bibata-Modern-Classic` cursor; the dark purple/cyan palette matches the app.
42. [ ] Configure a clean, minimal panel with BeatBox, sound settings, power, clock and help shortcuts.
43. [ ] Add a personalised welcome screen with a short first-use guide and configurable local greeting.
44. [ ] Design a branded LightDM greeter background; test legibility and preserve login access.
45. [x] Design an optional Plymouth boot/shutdown theme; test in VM and back up defaults before touching initramfs. — **done 2026-12-13 (deepseek).** Custom `jonos-beatbox` two-step Plymouth theme installed with animation frames and required assets; owner visually confirmed the branded splash at boot. Original theme/config backup is `/var/lib/jonos-beatbox/plymouth-original.txt`.
46. [x] Provide a safe default boot theme fallback and documented restoration steps. — **done 2026-12-13 (deepseek).** Original Plymouth theme selection is backed up; recovery notes live in [`RECOVERY.md`](RECOVERY.md) and the theme directory can be reverted without touching the app channel.
47. [ ] Add a tasteful lock screen background and verify account switching.
48. [x] Offer a branded desktop splash/loading screen while the HDD and browser start. — **done 2026-12-13 (deepseek).** GTK `splash.py` shows the wallpaper, “STARTING JONO’S BEATBOX” and an animated progress bar; it exits when the kiosk title is ready, capped at 90 seconds. Visually confirmed on the C260.
49. [x] Create a consistent About screen including version, offline status and credits. — **done 2026-12-13 (chatgpt).** [`index.html`](../index.html) includes a visible, clickable version badge and accessible About dialog with offline readiness, local microphone privacy and project credit. Evidence: `node --test tests/app-behaviour.test.mjs` → 114/114; headless Chrome opened and closed the dialog with no page errors. This is a development candidate only; physical deployment and stable release are pending.
50. [ ] Add a custom shutdown/restart menu or shortcut without granting unrestricted sudo.
51. [x] Create a clean desktop layout with no unnecessary icons or distracting startup apps. — **done 2026-12-13 (deepseek).** Jono’s desktop contains only the BeatBox launcher icon; the only enabled session autostart is BeatBox. The unnecessary Bluetooth applet autostart was disabled (`.desktop.disabled`).
52. [ ] Add a local help centre and matching printable quick-start sheet.

## P1 — C260 performance and resource optimisation

53. [ ] Benchmark cold boot, login-to-app time, CPU, RAM, disk I/O, rendering frame time and temperatures before changes.
54. [ ] Make lite mode selectable in the interface instead of only via URL; persist the choice.
55. [ ] Implement adaptive resolution and 15/20/25/30 FPS presets based on measured frame time.
56. [ ] Separate audio sampling and beat detection cadence from visual drawing cadence to retain responsiveness at low FPS.
57. [ ] Reduce idle CPU by pausing or throttling rendering when hidden, minimised or microphone inactive.
58. [ ] Profile all visual modes and remove unnecessary allocations, repeated DOM writes and redundant canvas redraws.
59. [ ] Test software rendering versus hardware acceleration; do not force GPU settings without evidence.
60. [ ] Optimise local assets, avoid heavyweight frameworks, external fonts and unnecessary browser tabs.
61. [ ] Evaluate ZRAM on actual RAM and workload; make optional and reversible, avoid disabling disk swap blindly.
62. [ ] Check startup services and background disk activity; disable only clearly unnecessary user-level items after measurement.
63. [ ] Measure HDD read latency and boot bottlenecks; avoid unsafe cache or filesystem tuning.
64. [ ] Test 30-minute and multi-hour soak performance, memory growth, disk writes and thermal throttling.
65. [ ] Create a lightweight local performance diagnostics panel with FPS, audio level, memory/CPU if available and actionable warnings.

## P1 — Sound analysis, calibration and visual effects

66. [ ] Add a microphone device selector with default-device fallback and clear input status.
67. [ ] Build a quiet-room noise floor calibration and a loud-drum clipping test with guidance on placement.
68. [ ] Improve automatic threshold, transient detection, debounce and hysteresis against false hits and double counts.
69. [ ] Show live RMS, peak, clipping indicator and input sensitivity meter.
70. [ ] Improve bass/mid/treble bands using actual sample rate and FFT bin frequencies.
71. [ ] Add configurable attack/release smoothing, peak hold and decay.
72. [ ] Distinguish approximate low/mid/high percussion energy without promising individual drum identification.
73. [ ] Add microphone disconnect/reconnect detection and user-visible recovery instructions.
74. [ ] Add explicit mute/pause with microphone tracks released and a persistent live-input indicator.
75. [ ] Create frequency spectrogram and waterfall modes with lightweight options.
76. [ ] Add circular spectrum, radial pulse, particle sparks, tunnel, starfield and bouncing equaliser effects.
77. [x] Add drum-themed virtual kit animation driven by broad frequency bands, labelled approximate. — **done 2026-12-07 (deepseek).** `drawKit()` draws a kick circle, snare square and hats triangle above the stage; each element's size and opacity follow its broad band group (low <6 bands, mid 6-18, high 18-32) plus a decaying pulse when that zone fires, and the caption reads 'approx. drum detection'. Silence classifies as no zone, so it does not light up falsely. Disabled under `prefers-reduced-motion`. Evidence: `node tests/app-behaviour.test.mjs` — kick/snare/hats classification, silence, and kit energy all pass (32/32).
78. [ ] Add ambient idle effects, smooth transitions and optional automatic mode cycling.
79. [ ] Add customisable palettes, presets, gradient controls and preset previews.
80. [ ] Expand pixel-art matrix patterns, custom geometry and brightness presets.
81. [ ] Add an easy preset editor with save, rename, duplicate, delete and local export.
82. [ ] Add safe brightness limits and reduced-motion mode; avoid rapid full-screen flashes or aggressive strobes.
83. [ ] Test visual contrast, dark-room readability and controls at native resolution.
84. [x] Add a deterministic audio simulation and synthetic transient fixtures for regression tests. — 9445bfc, 15/15 simulated checks. [Audio handoff and limitations](AUDIO-HANDOFF.md). Task 157 remains partial pending app integration.
85. [ ] Add support for optional USB microphones if onboard audio proves unsuitable, without requiring purchases.

## P1/P2 — Drum practice, musical tools and creative play

86. [ ] Add a configurable metronome with visual beat and optional quiet audio click.
87. [ ] Support common time signatures, subdivisions, accent beats and count-in.
88. [ ] Implement tap tempo with a stable rolling estimate and reset.
89. [ ] Improve rhythm challenge timing accuracy, adjustable difficulty, calibration and latency compensation.
90. [ ] Add practice patterns such as single strokes, doubles, paradiddles and simple grooves with original exercises.
91. [ ] Build a step sequencer and drum pattern editor with original or licensed synthetic sounds; no copyrighted tracks bundled.
92. [ ] Add a visual beat grid with adjustable tempo and guided practice.
93. [ ] Add a call-and-response rhythm game and short progressive challenges.
94. [x] Add local free-play hit totals, estimated tempo and session duration; clearly label estimates. — **done 2026-12-07 (deepseek).** The overlay now shows the running hit total, session duration as m:ss, and an estimated tempo from the player's own hits (median of the last 8 gaps, window 60-2000 ms so beginners playing slowly are measurable) rendered as '~N BPM'. Estimates are prefixed '~' and the kit caption says 'approx.'. Evidence: 500 ms spacing estimates 120 BPM and 1000 ms spacing estimates 60 BPM in `tests/app-behaviour.test.mjs`.
95. [ ] Add optional session history, personal bests and progress charts stored only on the device.
96. [ ] Add a practice timer, interval breaks and volume/hearing-safety reminders without pretending to measure calibrated dB.
97. [ ] Add MIDI input as an optional future feature, detecting connected devices without network access.
98. [ ] Add keyboard/touch controls and configurable shortcut hints for practice and visual modes.
99. [ ] Allow exporting/importing original rhythm patterns and creative presets as local JSON.
100. [ ] Add an interactive tutorial and a simple developer mode explaining how effects and audio bands work.
101. [x] Add a celebration screen for completing a practice goal, without ads, streak pressure or online leaderboards. — **done 2026-12-07 (deepseek).** Reaching 100 hits in a session fires a 2.6 s on-canvas celebration ('100 HITS! NICE ONE') and marks the goal done; combo milestones at 10/20/30/50/100 give a quieter 1.5 s celebration. Hits keep counting afterwards, there is no failure state, no timer pressure, no leaderboard and no network call. Personal bests are stored locally under `beatbox-best-v1`. Evidence: goal, celebration and continued counting all pass in the same suite.

## P1 — UI, accessibility and privacy

102. [ ] Redesign controls into a simple Play / Practice / Create / Settings / Help home screen.
103. [ ] Add large labelled buttons, responsive layouts, clear focus states and keyboard navigation.
104. [ ] Separate essential controls from advanced settings and use understandable labels.
105. [ ] Add low-motion, high-contrast and colour-vision-friendly palettes.
106. [ ] Make warnings and rhythm feedback readable without relying only on colour or sound.
107. [ ] Add accessible control names, meaningful status announcements and test screen-reader navigation.
108. [x] Ensure fullscreen controls can always be restored and the app is not a keyboard trap. — 2026-12-13. Chromium and Firefox passed tests/browser-access.cjs and tests/browser-input.cjs. Free Play restores focus after Show controls, H, Escape and fullscreen exit. The restore button passed a 640×480 hit test. Tutor exits via keyboard with backward navigation verified. OS kiosk controls remain a device check.
109. [x] Make microphone state, offline status and data handling clear in plain language. — 2026-12-13. Run node tests/browser-mic-state.cjs with Playwright. Chromium and Firefox verified all three pages with simulated microphones, explicit listening and off states, no repeated listening announcements and ended tracks. Free Play and Tutor ignore delayed startup after Stop. Restored missing privacy dialog from before stable sequence 26. Run tests/browser-privacy.cjs before publication.
110. [ ] Audit all app assets and requests for third-party dependencies, telemetry, ads and accidental network transmission.
111. [ ] Keep personal names beyond the project nickname, photos, messages, Wi-Fi details, device serials and logs out of the public repo.
112. [ ] Use least privilege for the Jono account, disable remote access by default, and avoid unnecessary browser extensions.
113. [x] Add a local data reset and a privacy explanation; do not record microphone audio by default. — 2026-12-13. Free Play → Settings & Help → Privacy & saved data. BeatBox analyses live audio locally and stores numerical kit features. No recording path in the three app pages. Run node tests/browser-privacy.cjs with Playwright. Both engines passed cancel, storage error, retry, deletion of all 11 app keys, unrelated data preservation and restart in temporary profiles. Close other BeatBox tabs before resetting.
114. [ ] Review and test loopback server access from another LAN device; confirm it is not exposed.

## P1 — Testing, quality assurance and release engineering

115. [ ] Add automated shell lint/syntax tests for installer, preflight and recovery scripts.
116. [x] Add automated Python server tests for allowed routes, blocked paths, port conflict and shutdown. — **done 2026-12-13 (chatgpt).** `d5aa72d` / `50867a4`: 13/13 native Python tests passed against extracted launcher, including exact responses, security headers, 18 blocked-path requests, unsupported methods, loopback, port conflict, shutdown and simulated browser retry lifecycle. Exact test blob verified; [evidence and limitations](SERVER-ACCEPTANCE.md). Installed launcher and real Firefox remain separate.
117. [x] Add a reproducible unit test harness for audio math, hit detection, tempo and settings validation. — **verified:** `a32981f` / `9ba0263`, 93/93 actual-source deterministic unit checks; see [CORE-UNIT-TESTS.md](CORE-UNIT-TESTS.md). Native CLI and physical gates separate.
118. [x] Commit the existing mocked rendering tests and extend them to all modes and normal/lite settings. — 2026-12-12, `node tests/app-behaviour.test.mjs` passed 83/83 including 42 mocked frame checks. Browser and hardware checks remain separate.
119. [x] Add real Firefox and Chromium browser tests for controls, storage, fullscreen and simulated microphone input. — 2026-12-13. Run `node tests/browser-input.cjs` with Playwright available. Headless Chromium and Firefox passed tap, keyboard sensitivity persistence, fullscreen entry and exit, nonzero fake microphone samples and track release. Chromium also registered a synthesized kick. Firefox uses a steady test tone. Physical capture remains separate.
120. [ ] Add screenshot-based UI regression checks for C260-native resolution and smaller screens. — **partial:** `0d7d43c` adds four viewport/two-theme artwork screenshot gate; native image fixtures passed, actual full-app browser execution and screenshot review still pending. [Evidence](GENERATED-ICONS.md).
121. [x] Test keyboard-only, reduced-motion and high-contrast flows. — 2026-12-13. Run node tests/browser-access.cjs with Playwright. Headless Chromium and Firefox passed forced colours and reduced motion together across Free Play, Tutor and Playground. Includes Tab focus, Escape return, Space activation, timer and settings, stage pads and suppressed Free Play particles and flashes. Full canvas, contrast and screen reader audits remain under 193 and 194.
122. [x] Test denied microphone, absent device, unplug/reconnect, browser crash, server crash and occupied port. — 2026-12-13 software checks. Run node tests/browser-input.cjs for simulated denial, missing, busy, unavailable input, Demo and ended-track recovery in Chromium and Firefox. Run node tests/browser-crash.cjs for occupied port, server loss and restart, Chromium crash and profile recovery. Both passed with Playwright. Restarts are test-driven. Physical unplug and kiosk acceptance remain separate.
123. [ ] Test offline install bundle, offline launch, reboot, power loss and recovery.
124. [ ] Test installer in supported Mint Xfce VM with no admin permissions granted to Jono; test optional autologin separately.
125. [ ] Use existing available runners or inexpensive local tests; avoid unnecessary paid CI compute or large retained artifacts.
126. [x] Add GitHub CI for static checks and browser tests, document runner prerequisites and distinguish skipped from passed. — [Runner guide](CI.md). PR 22 merged e24c2e2. [Hosted run](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49065961358) passed static checks and both engines. Stable manifest unchanged, so hosted payload check skipped. Local tests/stable-browser.cjs rejected sequence 26 in both engines and passed the preview of 7642b18.
127. [ ] Add version tags, changelog, reproducible release packaging and artifact checksums.
128. [x] Document architecture, config locations, startup flow and how to contribute custom effects. — **done 2026-12-13 (chatgpt).** [ARCHITECTURE.md](ARCHITECTURE.md), commit `4cd956f`: inspected actual three-page source and installer, mapped local storage/configuration, startup, update boundaries, and safe effect contribution/test workflow. Exact source readback and 26/26 repository links verified; documentation only, not installed-device acceptance.
129. [ ] Run a security/dependency/licence review before each release and keep release assets public-safe.
130. [ ] Perform final real C260 acceptance: cold boot, all effects, real claps/drums, offline, sound, display, controls, restart and temperature.

## P2 — Physical presentation, handover and future expansion

131. [ ] Clean the C260 exterior, screen, keyboard and vents using safe methods; check cables and power supply.
132. [ ] Plan stable placement near drums with ventilation, cable strain relief and no trip hazards.
133. [ ] Make a removable BeatBox badge or case label; avoid covering vents or permanent modifications.
134. [ ] Prepare a printed personalised gift card and quick-start guide with no private content committed.
135. [x] Prepare a simple parent/admin maintenance guide covering updates, backup, recovery and microphone troubleshooting. — **done 2026-12-13 (chatgpt).** [RECOVERY.md](RECOVERY.md) and [PARENT-QUICK-START.md](PARENT-QUICK-START.md), commits `949d619` / `c96a4a7`; safe rollback, verify-before-extraction, private profile backup and microphone guidance; repository links verified. Physical recovery remains separately gated.
136. [ ] Create a portable offline backup with installer, release checksums, presets and instructions. — **partial:** `2a155bc` / `eeea788` deterministic recovery builder with required installer payloads, external checksum/commit verification, 16/16 native tests, exact tested Git blobs verified. See [RECOVERY.md](RECOVERY.md). Real canonical release archive, private local presets/profile and verified separate copy still required.
137. [ ] Record actual spend and reuse existing parts where possible; no purchases without approval.
138. [ ] Do a final supervised play test with real percussion and tune input placement/gain at handover.
139. [ ] Prepare a Christmas-ready demo preset and attractive first-launch experience.
140. [ ] Wrap and label accessories; leave enough time for contingency before 22 December.
141. [ ] Explore optional external RGB strips or matrix via ESP32/WLED only after the screen-based gift is reliable.
142. [ ] Design optional local lighting integration with correct electrical power, current limits, isolation and enclosure; no mains modifications.
143. [ ] Investigate optional individual drum triggers only if requested, recognising cross-talk, wiring and calibration challenges.
144. [ ] Consider a dedicated Linux remaster/custom ISO only after the normal Mint installer has been proven and if repeated deployment justifies it.
145. [ ] Keep an ideas list for future creative coding, new effects and hardware modules without making them Christmas blockers.

## Added 7 December 2026 — from the code review

Appended after a line-by-line review of `index.html`, `setup-linux.sh` and `verify-linux.sh`
(see [CODE-REVIEW-2026-12-07.md](CODE-REVIEW-2026-12-07.md)). These ten were not covered by tasks
1–145. Existing IDs are unchanged; numbering continues.

146. [ ] [P1] **Microphone feedback-loop guard.** The C260's built-in speakers are captured by its built-in microphone, so the visualiser can react to its own output and self-sustain. Detect the condition, default to low volume or headphones for audio-bearing modes, and explain it in the guide. (review finding 26)
147. [ ] [P0] **Disable audio source suspend-on-idle** for the BeatBox capture path (PipeWire node property or PulseAudio module). Today the first drum hit after a period of silence is delayed or dropped entirely, which reads as a broken app. Verify by comparing a hit after 60 s of silence with one during continuous play. (review finding 35)
148. [ ] [P1] **Disable OS-level echo cancellation, AGC and noise suppression** on the BeatBox capture path, not only in the `getUserMedia` constraints — the audio daemon can process the stream regardless of what the page requests. (review finding 37)
149. [ ] [P1] **Lower the audio quantum for the BeatBox session** and record a measured capture-latency baseline (`arecord`, `pw-top`) in the diagnostic report so regressions are detectable. (review findings 38, 40)
150. [ ] [P0] **Ship a pre-seeded Firefox profile (`user.js`)** that suppresses update, first-run and session-restore UI — an update prompt in kiosk mode is a realistic Christmas-morning failure — and decide *explicitly* whether to auto-grant microphone permission inside that profile only. This must be reconciled with the "never globally grant microphone access" rule in task 25: the proposal is a scoped, single-origin, localhost-only grant, because a child cannot click "Allow" if the profile is ever recreated. (review findings 43–45) — **partial:** 60af11e/6488437 safe dedicated profile seeder, 8/8 native tests; no global grant or disabled security updates. [KIOSK-PROFILE.md](KIOSK-PROFILE.md); physical provisioning and browser verification pending.
151. [ ] [P0] **Install earlyoom or verify an equivalent OOM policy.** Without it a low-RAM C260 degrades into thrashing the mechanical disk and appearing frozen; it is better to let the browser be killed and restarted by task 23's supervisor. (review finding 52)
152. [ ] [P1] **Cap journald growth** (`SystemMaxUse`) and evaluate `noatime` to reduce needless HDD writes. Measure first — consistent with the caution in task 63. (review findings 53, 54)
153. [ ] [P1] **Hide the mouse cursor after inactivity in kiosk mode** (`unclutter`); a stray pointer sitting over the visualiser reads as a bug. (review finding 46)
154. [x] [P0] **Enforce a hard flash-rate ceiling of fewer than 3 flashes per second** (WCAG 2.3.1) with an automated check, not merely a guideline. A loud drum kit driving full-screen flashing is the highest-risk combination in this project. (review finding 71) — **done 2026-12-07 (deepseek).** `allowFlash(now)` keeps a rolling one-second window and refuses more than three flashes; the screen-edge flash and combo milestones spend from it, while text celebrations do not (they are not flashes) and under `prefers-reduced-motion` no budget is spent at all. Particles continue so the app still feels alive when the budget is exhausted. Evidence: `tests/app-behaviour.test.mjs` — 10 hits in one second yield at most 3 flashes, particles still spawn, reduced motion spends zero.
155. [ ] [P1] **Add an explicit parent-exit PIN flow** for leaving kiosk or changing settings, so Alt+F4 is not the only escape and Jono cannot wander into the administrator desktop. Extends task 29 rather than replacing it. (review findings 49, 75)

## Implementation progress — 7 December 2026

- Task 1: **procedure delivered; physical verification pending** — [first-boot guide](FIRST-BOOT.md).
- Task 3: **inventory script delivered; actual C260 report pending**.
- Task 4: **read-only diagnostics implemented; Linux execution pending** — [diagnose-linux.sh](../diagnose-linux.sh).
- Tasks 11–12: **Mint/Xfce/architecture/admin/free-space checks and dry-run implemented; runtime tests pending**.
- Task 15: **pinned bootstrap and Git blob integrity checks implemented; release SHA-256 publication and real installation pending**.
- Tasks 21 and 23: **loopback HTTP security headers and bounded nonzero-exit retries implemented; real browser and crash tests pending**.
- One-command setup: [install.sh](../install.sh), pinned payload revision `72d13d9`. Review the README before first installation.
- All other checklist entries remain open; no hardware-dependent tasks are marked passed.

## Added from comparable-app research (deepseek, 2026-12-07)

Derived from actually reading comparable software, not from category labels. Sources and evidence:
[COMPARABLE-APPS.md](COMPARABLE-APPS.md). Existing IDs unchanged; numbering continues.

156. [x] [P0] **Cut the audio analysis hop to ≤ 12 ms and decouple it from rendering.** aubio's `onset`/`tempo` classes default to `hop_size=512` — 11.6 ms at 44.1 kHz — whereas we analyse only once per rendered frame (32–40 ms in `index.html`), so hit timing is frame-quantised and a transient can fall between two samples. This is the root cause behind several separate symptoms. (evidence: aubio docs; extends task 56) — **verified complete in registry:** 3601362: independent 10ms mic timer, render loop no longer gates audio sampling, release clears timer; 6e0ac44 stable seq18. Verification: tests/app-behaviour.test.mjs 114/114; test-onset-calibration.cjs PASS (full output gate true; existing suite compared synthetic profiles); inline index script node --check and audio-detector.js node --check passed; diff check clean. Research synthesis identifies segment/classify, temporal+spectral descriptors, supervised models/user adaptation; Free Play full-kit classifier still outstanding. Stable is published; Lenovo adoption is not independently verified.
157. [ ] [P1] **Make the onset detection method selectable, defaulting to spectral flux.** aubio exposes several onset methods through `specdesc`; ours is a single hand-tuned RMS-derivative. Exposing a choice lets us A/B it against real drumming instead of arguing from theory. (aubio; extends 68)
158. [ ] [P1] **Show and score against an estimated tempo.** aubio provides beat tracking (`aubio.tempo`); we score against a slider the player never touches. Detect the tempo they are actually playing at, display it, and use it for scoring. (aubio; extends 23 and 88)
159. [ ] [P2] **Evaluate Butterchurn as an optional second visual engine.** Its `createVisualizer(audioContext, canvas, {width,height})` + `connectAudio(audioNode)` API is the same shape as our input path, so it can be tried without restructuring the app. Gate inclusion on measured GPU cost on Bay Trail. (Butterchurn; extends 95)
160. [x] [P1] **Blend between visual modes instead of cutting.** Butterchurn's `loadPreset(preset, blendSeconds)` cross-fades over a duration; our mode switch is a hard cut, which is jarring on a drum-driven display. Applies to manual changes and idle auto-cycling. (Butterchurn; extends 78) — **done 2026-12-07 (deepseek).** On a mode change the previous frame is snapshotted to an offscreen canvas and cross-faded out over 420 ms, so switching effects reads as a transition rather than a hard cut. Evidence: the harness asserts a blend starts on switch, the new mode becomes active, and the blend completes rather than lingering.
161. [ ] [P2] **Trial a curated preset pack** (`butterchurn-presets`) as an optional mode, chosen for frame cost on the C260 before adoption. (Butterchurn; extends 95)
162. [x] [P1] **Record analysis parameters in diagnostics** — hop, fft size, method, sample rate — so any measurement taken on the C260 can be reproduced later. (extends 65) — **done 2026-12-07 (deepseek).** `diagnostics()` returns sample rate, fft size, smoothing, the effective hop in ms, mode, estimated BPM, device pixel ratio, reduced-motion state and the analysis method (`analyser-per-frame`), and pressing **d** draws them on screen. This is what makes a measurement taken on the C260 reproducible later. Evidence: exposed through the harness and asserted in `tests/app-behaviour.test.mjs`.
163. [ ] [P1] **Add a click-track calibration test** asserting that detected onsets land within ±12 ms across the whole capture path, using a synthetic reference signal rather than a live microphone. (extends 84 and 117)

## Added from the second comparables sweep (deepseek, 2026-12-07)

From reading Tone.js, hydra and p5.sound. Sources: [COMPARABLE-APPS.md](COMPARABLE-APPS.md).
Priorities here reflect the fact that timing accuracy is what makes the gift feel like an
instrument rather than a toy.

164. [x] [P0] **Schedule the metronome and beat grid on the Web Audio clock with lookahead**, not from `requestAnimationFrame`. Tone.js's headline feature is a global transport for synchronising and scheduling events; our beats are fired from the render loop with `performance.now()`, so every click carries 32–40 ms of frame jitter and drifts under GC pauses. (Tone.js) — **software complete:** 476b831 integrates actual Tutor audio clock, 120 ms lookahead, count-in and stale-click handling; 12/12 timing and 339/339 musical checks passed, exact blobs verified. Physical performance remains under 198/199.
165. [ ] [P1] **Use one clock for sound, scoring and visuals.** Today the child hears a beat scheduled by one clock and is scored against another, so "nice timing" can be wrong even when the playing is right. Assert in tests that audible and scored timestamps agree within tolerance. (Tone.js; extends 89)
166. [ ] [P1] **Adopt fixed buffer/hop overlap-add analysis** (1024/512, the aubio default ratio) instead of reading the analyser once per frame, keeping latency low while raising timing resolution. (aubio; implements 156)
167. [ ] [P1] **Detect WebGL availability and fall back to Canvas2D**, logging which renderer is active. hydra is explicit that it needs Chrome/Chromium with WebGL, and Bay Trail is a 2013-era GPU — any WebGL design needs a detected fallback rather than an assumption. (hydra; extends 59)
168. [ ] [P2] **Evaluate framebuffer-feedback visuals** (hydra's compositing model) as an optional mode, chosen for frame cost before adoption. (hydra; extends 95)
169. [ ] [P1] **Do not adopt archived or unmaintained libraries.** p5.sound was sunsetted, archived and deprecated in December 2023; a Christmas gift must not depend on an abandoned library. Vendor small auditable helpers instead. (p5.sound)
170. [ ] [P1] **Enforce a zero-network runtime with a test**: no CDN, no web fonts, no external requests when the app runs, so offline operation cannot silently regress. (extends 28 and 110)
171. [ ] [P1] **Provide estimated drum-family recognition with clear visual feedback.** Use the existing low/mid/high mic analysis to label a hit as likely kick/low drum, snare/mid drum or cymbal/hat, visibly pulse the corresponding neon kit element, and clearly disclose that one room microphone cannot identify individual drums exactly. Verify each category with physical strikes; retain no audio.

172. [x] [P1] **Add a Play Store-style Settings update panel.** Report locally verified installed release, last check, checking, update available/downloading, latest installed, offline/error and rollback states. Manual check triggers only the existing restricted app updater; safe user-controlled reload, no external browser requests. Verify on Lenovo. — **done 2026-12-13 (deepseek).** Integrated `update-status.py`/`version-switch.py` into the fixed root-owned launcher, provisioned both request markers and the restricted path unit, and verified on the C260: Settings showed “Latest update is already installed”, installed release 18, manual check timestamp updated and journal recorded a check with no new release. `GET /update-status.json` returned `{state: current, installed: 18, latest: 18}`.

173. [ ] [P1] **Add safe version selection in Settings.** List retained verified app releases, allow an explicit confirmed switch, hold a selected older release until automatic updates are resumed, preserve preferences and the anti-downgrade floor, revalidate hashes, and show actual installed state. No arbitrary Git URLs, root commands or OS downgrade. Verify on C260.

## Whole-app design quality and owner visual acceptance

174. [ ] [P0] **Baseline and design review.** Capture actual Free Play, Tutor, Playground, all four Playground activities, Sound Desk and Settings before changes; record source SHA, viewport, theme and state. Audit screenshots against every principle in DESIGN-QUALITY.md; document specific defects, not generic aesthetics. (Design acceptance refinement of tasks 36,83,120; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

175. [ ] [P0] **Single shared visual system.** Define reusable semantic colour, type, spacing, radius, elevation, icon and state tokens across all three shipped HTML pages; preserve offline inlining. Compare computed styles and shared theme persistence, including dark/light/high contrast. (Design acceptance refinement of tasks 36,105; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **partial:** shared accessibility CSS integrated on all three pages in 476b831/81c1db9; actual computed-style/high-contrast verification pending.

176. [ ] [P0] **Purposeful visual hierarchy.** One main action per screen; make stage or active gameplay dominant, place key status beside it, downplay diagnostics. Test initial view without scrolling on native display; reviewer identifies primary action without explanation. (Design acceptance refinement of tasks 102–104; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

177. [ ] [P0] **Beautiful startup/home screen.** Build a stage-led welcome with large original illustrated Play, Practice, Create, Arcade, Jam and Adventure choices, a clear quick-start action and settings/help. Every card opens working content; no modal tutorial prerequisite or extra server routes. (Design acceptance refinement of tasks 43,102; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **partial:** 81c1db9 integrates all nine home illustrations; native visual acceptance pending.

178. [x] [P0] **Free Play transformation.** Replace toolbar-heavy initial view with a large framed live stage, clear Start/Stop, current effect and mic status. Group 11+ effects into intuitive categories with local previews; move advanced adjustments into accessible Settings. Preserve every existing mode and control. (Design acceptance refinement of tasks 76–82,102–104,171; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **software complete:** 9e4830a/325516b: 12 local static previews, all original choices/groups, actual selection/classic filtering; 32/32 checks; historical PR10 browser evidence. Current visual/device acceptance tracked separately.

179. [ ] [P0] **Navigation and transport consistency.** Use identical labelled Home/Back, activity navigation, Settings, Help and Start/Stop conventions; show current activity and restore focus on return. Test route changes, unsaved creative state and no duplicate running audio/mic sessions. (Design acceptance refinement of tasks 98,102,108; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

180. [ ] [P0] **Colour harmony and semantic roles.** Use restrained midnight blue, turquoise and violet with warm reward accents, not competing rainbow chrome; reserve functional colour for action/status and let stage art vary. Verify normal, hover, focus, disabled, selected, error and light/dark/high-contrast pairs. (Design acceptance refinement of tasks 36,79,83,105–106; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **partial:** stronger control borders integrated in all pages; computed state contrast pending.

181. [ ] [P0] **Typography and distance readability.** Use one offline system font family, limited type scale, clear headings and tabular timing/level numbers. Start at 16px body/control text, 14px secondary and 24–32px titles; increase where native-distance tests demand it. No critical instructions in tiny text. (Design acceptance refinement of tasks 36,83,103; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **partial:** shared primary control/readability CSS integrated; native distance review pending.

182. [ ] [P0] **Spacing, alignment and grouping.** Use consistent 4/8/12/16/24/32px spacing tokens and alignment grid; group related controls, reduce competing borders, allow whitespace. No clipped controls or unexplained empty dead space; inspect native and small viewports. (Design acceptance refinement of tasks 36,103–104; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **partial:** shared spacing/radius tokens and grouped settings integrated; viewport review pending.

183. [ ] [P1] **Original visual identity.** Create coherent locally drawn drum icon, original activity illustrations, distinctive stage scenery and recognisable labelled icons with consistent stroke weight; avoid generic UI clutter, licensed artwork or web fonts. Tie branding across existing pages and About. (Design acceptance refinement of tasks 36,40,49; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **partial:** nine AI-generated originals plus optimised assets on main (`42ce490`/`ea2533d`); artwork integrated in Drum Studio and Playground (`5163b98`/`e336a9c`), 29 structural checks passed, 9/9 offline Chromium image fixture decodes; Free Play transformer ready, 16 structural checks passed, active app:index claim prevents writing. [Evidence and handoff](GENERATED-ICONS.md). Full browser/physical acceptance pending. Follow-up: browser acceptance harness `0d7d43c` committed; native image fixture checks 24/24, actual browser navigation blocked by environment. Stable sequence 14 (v1.0.13, `d710f1e`) verified to contain Studio/Playground artwork; index and physical adoption pending. — **partial follow-up:** 81c1db9 integrates remaining Free Play artwork, all three pages now contain artwork; stage and actual visual acceptance pending.

184. [ ] [P1] **Neon stage artistry.** Refine perspective, depth, drum shapes, skin highlights, stage lights, idle ambience and impact decay; give low/mid/high distinct shape and motion. Clearly label family estimates; no claim of exact individual drums; no aggressive flash. (Design acceptance refinement of tasks 76–82,171; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

185. [ ] [P1] **Practice screen design.** Make scrolling notes/lanes, beat marker and next instruction primary; group 30 lessons by level with searchable or grouped selector, simple transport, optional coach/timing/Wait Mode. Preserve original lessons, metronome, tap tempo and practice controls. (Design acceptance refinement of tasks 86–90,92,100; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

186. [ ] [P1] **Arcade design and feedback.** Give all five games coherent ready/listen/count-in/play/results states, large cue lanes, restrained feedback, early/late/missed text and retry/next. Avoid colour-only cues, punitive scores and manipulative streaks; verify each game end-to-end. (Design acceptance refinement of tasks 89,93,95,101,106; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

187. [ ] [P1] **Jam Along design.** Show band identity and four arrangement sections with clear count-in, active section, tempo and instrument mute/solo state. Stage is primary, advanced mix controls secondary. Preserve all five styles, four modes, original offline audio and guide suppression. (Design acceptance refinement of tasks 86–93,104; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

188. [ ] [P1] **Adventure and progress design.** Give five worlds distinct original visual character; show 15 missions, progress, clear unlock reasons and optional cosmetic rewards. Keep free play accessible, no pressure, no network; verify persisted achievements and reset scope. (Design acceptance refinement of tasks 95,101; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

189. [ ] [P1] **Beat Creator design.** Retain the 4×16 sequencer and original playback, improve visual beat grouping, selected/accent/current states, clear transport and accessible keyboard/touch pad labels. Preserve import/export, undo and saved grooves. (Design acceptance refinement of tasks 91–92,98–99; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

190. [x] [P0] **Settings information architecture.** Organise Appearance, Sound, Accessibility, Software updates, Help/About; show advanced sound desk as a deliberate separate destination. Preserve all settings and defaults, keyboard access, local privacy and recovery; no placeholder actions. (Design acceptance refinement of tasks 104,109,172–173; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **partial:** 81c1db9 five labelled settings groups, existing controls/IDs and four scripts retained; 10/10 grouping checks; actual browser and keyboard review pending. — **software complete:** 77fff23/0e1bcf5: grouped settings, real About action, individually labelled colours, custom visibility, duplicate reset removed from visible tab order. 45/45 current source checks; existing browser interaction evidence from PRs 15–20; final browser and installed service acceptance remain separate.

191. [ ] [P1] **Professional sound desk polish.** Use a consistent channel-strip grid, labelled input/output routing, legible meters/scales, faders, mute/solo, clipping indication and device hotplug states. Preserve real underlying controls; distinguish digital dBFS/estimates from calibrated SPL, do not claim whole-OS control without verification. (Design acceptance refinement of tasks 65,66–75,85; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

192. [ ] [P0] **Update and version UX.** Show actual semantic version and release sequence, checking/download/current/offline/error/pinned states, last successful check, confirmed reload and safe retained-version selection. Test desktop fallback when older releases lack picker; preserve anti-downgrade floor and restricted updater. (Design acceptance refinement of tasks 49,172–173; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **partial:** 6e4d7a8 fixes stale refresh, temporary polling failures and last known update state; 11/11 checks; physical version switch/desktop fallback pending.

193. [ ] [P0] **Motion and sensory safety.** Animation must communicate a beat, cue, progress or transition; avoid perpetual unnecessary movement, full-screen flashes or abrupt luminance changes. Respect OS and local reduced motion on every page; verify static equivalents and WCAG flash criteria. (Design acceptance refinement of tasks 78,82,105; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **partial:** OS reduced-motion and forced-colour CSS integrated across three pages; Canvas safety acceptance pending. — **partial follow-up:** 2d833d3 shared persistent reduced motion across all three pages, 11/11 fixtures, 339 musical checks, native Chromium preference fixture. [SHARED-MOTION.md](SHARED-MOTION.md); full-app visual and flash verification pending. — **partial:** run 49068847944 both browsers passed keyboard/reduced-motion/forced-colour and live status; Chromium full visual motion flow passed before layout assertion. Flash analysis remains.

194. [ ] [P0] **Accessibility and interaction states.** Meet WCAG 2.2 AA relevant contrast targets (4.5:1 normal text, 3:1 large text and required non-text controls), visible focus, labels, keyboard/escape and no colour-only feedback; aim ≥44×44 CSS px for child-facing primary controls. Test screen-reader status without announcing each hit. (Design acceptance refinement of tasks 83,103,105–109,121; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **partial:** shared focus/selection/target-size/contrast improvements integrated; real browser and screen reader review pending.

195. [ ] [P0] **Responsive layout and scaling.** Test actual Lenovo native resolution, 1366×768, 1280×720, 390×844 and 200% browser zoom; verify no document horizontal overflow except purposeful sequencer/desk subregions, no inaccessible clipped controls, safe scrolling and restored fullscreen. (Design acceptance refinement of tasks 103,108,120; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **partial:** run 49068847944 measured 70 Chromium combinations; six 390px overflow defects; 242ad0c wraps mobile pads, adds offender reporting; Mobile patch 242ad0c is committed; current CI run 49069139291 has not completed. Physical resolution/actual zoom still required.

196. [x] [P0] **First-run and failure experience.** Quick start without manual, optional short guided first beat, clear permission/calibration, listening, paused, disconnected, offline and unavailable states; always offer pads or keyboard fallback. Measure time to first playable feedback; target ≤10s after permission, not a guaranteed startup time. (Design acceptance refinement of tasks 25–29,100,109,122; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **verified software complete:** 3f2899e cancels pending autostart and retry on Stop; run 49068847944 actual Chromium/Firefox input and mic-state tests passed, Chromium 7074 ms first new kick, Firefox 1533 ms readiness. Physical kit separate.

197. [ ] [P1] **Microcopy and emotional design.** Use short encouraging verbs, consistent labels, constructive corrections and simple instructions. Rewards celebrate playing and creativity rather than performance pressure; no accounts, ads or recording. Provide adult help without cluttering child-facing UI. (Design acceptance refinement of tasks 95–96,100–101,109; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

198. [ ] [P0] **Performance-aware visual quality.** Measure candidate against current baseline using same device/settings/input and repeatable duration; report median/p95 frame interval, CPU/memory and dropped/late audio events. Keep lightweight Canvas2D and bounded effects; target smooth ≥25fps on C260 where baseline permits, no >10% regression without explicit review. Do not invent benchmark results. (Design acceptance refinement of tasks 53–65,156,164–168; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)

199. [ ] [P0] **Real-browser visual regression.** Run native Chromium and Firefox with deterministic synthetic inputs, fixed viewport/theme/state and offline network trace; capture before/after idle, hit, practice, arcade, jam, adventure, creator, desk, settings and version states. Review screenshots manually, preserve actual test results and distinguish skipped tests. (Design acceptance refinement of tasks 119–122,170; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).) — **partial:** CI run 49068847944 both engines functional tests passed, 70 Chromium visual records, six mobile layout failures; 242ad0c responsive fix and independent engine reporting. Mobile patch 242ad0c is committed; current CI run 49069139291 has not completed. Manual screenshot review pending.

200. [ ] [P0] **Owner visual acceptance and release.** Provide a concise screenshot contact sheet and per-principle checklist mapped to exact commit; obtain owner design acceptance before claiming whole-app redesign complete. Release owner runs existing regressions, verifies actual installed version/hashes and native display; keep previous stable available. No claim of beauty from passing syntax tests alone. (Design acceptance refinement of tasks 127,130,139–140,172–173; see [DESIGN-QUALITY.md](DESIGN-QUALITY.md).)


## BeatBox Flow — evolving worlds, streaks and permanent progression (201–224)

Owner-approved direction, 13 December 2026. The better the drummer plays, the more alive the selected world becomes. Begin with a beautiful quiet scene; build visual layers as a streak grows, then smoothly return to the same base scene when it ends. Retain XP, levels, cosmetics and personal bests. No lost progress, daily streak pressure, leaderboard, punishment, purchases, login or network dependency. Existing P0 priorities and gift-ready release gate are unchanged. All new tasks are P1; safety and acceptance tasks are mandatory gates for enabling Flow in stable. Reuse existing scoring, tempo, artwork and motion systems. Reference inspiration: Ragnarock's charged drum feedback, Rock Band 4 performance streaks, Taiko no Tatsujin's friendly gauge, Beat Saber's combo thresholds, Fortnite Festival performance effects and Synth Riders' reactive stages. Use original artwork/code, not copied assets.

### Core mechanics

201. [ ] [P1] **Shared Flow streak engine.** Implement a deterministic shared state machine for Free Play, Arcade/Adventure and compatible Tutor/Jam modes: current streak, best, tier, next threshold, transition and XP delta. Use monotonic clock and hit/miss/pause/reset events, not rendering frames. Acceptance: unit tests at every boundary, duplicate events, resets, clock anomalies and mode changes; one scoring pipeline. Depends on 88–89,117.

202. [ ] [P1] **Tempo-aware Free Play streaks.** Replace fixed 900 ms gap with forgiving bounded inactivity window based on confident beat interval/subdivision estimates, with safe fallback. Distinguish activity streak from accuracy. Acceptance: synthetic 60/90/120/160 BPM, subdivisions, fills, short breaks and silence; no reward from elapsed time alone. Depends on 201,156–158.

203. [ ] [P1] **Live accuracy-based guided streaks.** Reuse target matcher and calibrated audio clock; resolve every expected note once, count only accepted hits, reset when a genuine target expires. Preserve difficulty tolerances and lane semantics. Acceptance: perfect, early, late, wrong, extra, simultaneous, missing and rest fixtures agree with final score; count-in and demo audio earn nothing. Depends on 201,89,163–166,186.

204. [ ] [P1] **Streak break and visual return.** On true miss, inactivity timeout or session end reset current streak to zero; ease layers back to original scene over proposed 600–1200 ms. New hits during decay rebuild without stale effects; pause freezes, new session clears ephemeral state only. Acceptance: fake-clock timeout without next hit; XP/best retained; no lingering particles/timers; reduced-motion immediate static return. Depends on 201–203.

205. [ ] [P1] **Duplicate and false-hit protection.** Use a single accepted onset/input path, deduplicate event IDs without suppressing genuine rolls/simultaneous supported inputs. Exclude noise, speech, calibration and playback events; microphone classification remains approximate. Acceptance: silence/noise/music/roll fixtures, repeat-ID tests, separate extra/missed-hit reporting. Depends on 25–27,66–74,85,146–149,201–203.

### XP and progression

206. [ ] [P1] **Local XP ledger and compatibility.** Proposed initial 5 XP per accepted eligible hit, no deduction on misses, independent of tier. Versioned bounded local storage with validated safe integers and idempotent awards; preserve beatbox-best-v1, Playground progress and saved beats. Acceptance: duplicate, corrupt/blocked storage, reload, migration, export/restore and explicit reset tests; no audio recordings/uploads. Depends on 201,205,95,113.

207. [ ] [P1] **Player levels and progress bars.** Document monotonic level curve with achievable early milestones, next-level XP target and separate session/lifetime XP. Acceptance: exact boundaries, multi-level awards, zero/max and reload tests; consistent levels across modes, no gameplay obstruction or daily requirements. Depends on 206.

208. [ ] [P1] **Milestones and personal records.** One gentle celebration per crossing 5/10/20/35/50/100; display current/best streak and XP separately; preserve records on miss, avoid repeated popup spam and per-hit screen-reader announcements. Acceptance: boundary, repeated rounds, pause/count-in and best retention tests. Depends on 201,204,206–207,101.

209. [ ] [P1] **Optional cosmetic rewards.** Local unlock rules for drum skins, palettes, effects, badges and special cosmetic environments; preview, requirement and equipped state. Core worlds, lessons and accessibility stay available without grinding. Acceptance: unlock boundaries, equip/unequip, persistence, corrupt fallback and reset scope; no paid/random rewards. Depends on 206–208,183,188.

### Visual development

210. [ ] [P1] **Seven-tier visual system.** Data-driven tiers Ready (0), Awakening (5), Groove (10), Flow (20), Supercharged (35), Legendary (50), Ultimate (100+), with cumulative bounded layers: gentle lights/movement, particles, environmental change, richer energy trails, world-specific spectacle and celebration. Thresholds are initial playtest values. Acceptance: all seven boundary snapshots, stable zero/reset, capped tier above 100; brightness/flash rate must not increase with tier. Depends on 201,204,193.

211. [ ] [P1] **Rhythm Forest transformation.** Original fireflies, blooming plants, illuminated trees, gentle animal movement and flowing magic layered on base forest. Acceptance: seven distinct states plus reset, clear gameplay cues and static reduced-motion variants. Depends on 210,183.

212. [ ] [P1] **Neon City transformation.** Illuminate buildings, holograms, street trails and skyline visualiser with bounded non-strobing highlights. Acceptance: seven states plus reset, clear foreground cues, no high-contrast flashes or obscuring sweeps. Depends on 210,183.

213. [ ] [P1] **Space Dome transformation.** Add stars, orbiting planets, comets and gentle auroras over recognisable observatory base. Acceptance: seven states plus reset, bounded orbit/particle counts, static equivalents and no hidden-view animation. Depends on 210,183.

214. [ ] [P1] **Volcano Stage transformation.** Reveal glowing rocks, flowing lava, embers and increasingly awakened volcano; warm local glows instead of explosive full-screen flashes. Acceptance: seven states plus reset, clear note cues, bounded effects and static equivalents. Depends on 210,183.

215. [ ] [P1] **Galaxy Arena transformation.** Add constellations, cosmic rings, nebula layers and gentle galaxy motion; original cosmic celebration at 100 hits. Acceptance: seven states plus reset, static equivalents, no disorienting camera movement or obscured cues. Depends on 210,183.

216. [ ] [P1] **Live streak and XP HUD.** Large current streak, tier label, next-tier bar, session XP and personal best; lifetime level/progress secondary. No colour-only cues. Acceptance: native, 1366×768, 1280×720, 390×844 and 200% zoom, keyboard access, no overlap/clipping, readable zero/max/pause and no announcement spam. Depends on 201,206–210,175,181,194–195.

217. [ ] [P1] **Original layered artwork integration.** Reuse five approved illustrations and coordinate ARTWORK-59; create only missing transparent overlays/optimised local assets with consistent perspective and palette. Document provenance, licence, manifest and sizes; preserve offline inlining or release allowlist. Acceptance: all assets decode offline, no duplicate/placeholders, before/after contact sheets reviewed, no external runtime fetch. Depends on 183,188,211–215.

218. [ ] [P1] **Beat-synchronised scene effects.** Tie local pulses, particles and trails to accepted hits and reliable tempo via existing Canvas2D loops; separate events from render frame rate, bounded pools/decay, no hidden rendering, extra audio capture or audio-thread visual work. Acceptance: timing/hidden/resume/rapid-hit fixtures, bounded allocations, no scoring/audio regression at maximum tier. Depends on 201–205,210–217,198.

### Quality and release

219. [ ] [P1] **Visual intensity and sensory safety (Flow release blocker).** Persist Gentle (proposed default), Dynamic, Spectacular and Flow-off. OS/local reduced motion overrides intensity with meaningful static equivalents. Enforce existing flash limiter, no full-screen flashes/strobes/camera shake; applicable WCAG 2.3.1 and contrast. Acceptance: worst-case rapid-hit flash analysis across all worlds/tiers/themes/settings, native browser screenshots, settings persistence. Depends on 154,193–194,210–218.

220. [ ] [P1] **Fair rests, pause and recovery.** Intentional guided rests, count-in, pause, hidden tab and reconnection never create false misses or XP; stop/mode changes clear ephemeral state without losing achievements. Neutral encouragement, optional streak display. Acceptance: long-rest, visibility, pause/resume, permission denial, detector restart/retry fixtures, no stale events. Depends on 202–205,197,219.

221. [ ] [P1] **Input and scoring regression suite.** Exercise microphone simulation, keyboard, touch/pad and supported MIDI/hardware via shared scorer; all five arcade games, 15 adventure missions, Free Play and applicable Jam/Tutor integrations. Acceptance: deterministic Chromium/Firefox tier progression, exact score/XP, break/rebuild, no duplicate rewards, silence, permissions, offline operation; existing suites green. Depends on 201–220,119–122.

222. [ ] [P1] **Persistence, migration and privacy suite.** Test reload, offline restart, upgrades and retained-version rollback, denied/corrupt storage, export/import and explicit progress reset. Acceptance: versioned save fixtures and actual browser tests prove XP/best/cosmetics survive streak reset; reset removes only documented scope, unrelated data and beats retained, zero unexpected network requests. Depends on 206–209,219,113,127.

223. [ ] [P1] **Lenovo C260 physical and performance acceptance.** Compare same stable baseline/candidate at native display using identical inputs, each world at maximum tier and 60-minute soak. Record median/p95 frame intervals, CPU, RAM/swap, misses/extras and latency; target ≥25 fps where baseline permits, no >10% regression without explicit review. Confirm real-kit play and comfortable visuals; use physical owner/lease, adapt visual budget without slowing scoring. Depends on 198,218–222.

224. [ ] [P1] **Flow visual acceptance and stable delivery.** Capture before/after, all 35 world-tier states plus reset, reduced-motion and intensity variants in Chromium/Firefox; manually review clarity, art, safety and owner approval. Record exact commit, tests, assets and device evidence. Release owner publishes immutable allowlisted offline package through existing gate, verifies installed Lenovo version and rollback. No enabling Flow in stable before 219–223 pass. Depends on 201–223,199–200,172–173.


### Flow implementation handoff — 13 December 2026

PR [#25](https://github.com/Parris-Tech-Services/JonosBeatBox/pull/25) implements the expanded shared progression, all five world layers, reward equipping, portable backups, Adventure context and Tutor integration. Native Chromium and Firefox suites pass including all 35 rendered world/tier states, cross-page XP, Tutor pause/rest/Wait Mode, and embedded kit decay/reduced-motion checks. See [the detailed 201–224 evidence ledger](FLOW-FINAL-INTEGRATION.md) and [physical/release checklist](FLOW-C260-ACCEPTANCE.md). Candidate workflow: [49077013962](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49077013962). Stable sequence 31 predates this candidate. Keep the acceptance boxes open where the full specified hardware, photosensitivity, layout, rollback or owner-review evidence is missing; publication of an older stable release is not a substitute. DeepSeek owns physical/release acceptance.


## Creature Quest — Tuxemon artwork and musical companions (225–245)

Owner-requested 13 December 2026. Separate optional offline mode, using appropriately licensed Tuxemon artwork; independent project, no official Pokémon assets or endorsement. Start small, reuse validated BeatBox progression and input, and never delay the working gift for optional content.

225. [x] [P1] **Creature Quest scope and naming.** Independent BeatBox creature section; no Pokémon logos, official characters, endorsement, or paid mechanics. Keep gift-ready core priorities. — **Name and independent scope established in the native candidate.** — **Verified software acceptance:** Independent Creature Quest name, native entry and original gameplay scope; pinned Tuxemon credits and no endorsement in assets/tuxemon/ATTRIBUTION.md. Optional mode; full roster licensing and physical acceptance remain 226/244.

226. [ ] [P1] **Licensed Tuxemon import.** Audit each creature's creator, source, exact licence, immutable revision and modification notes. Import original sheets, hash verification, CC BY-SA notices and accessible credits. Starter six imported in this slice; audit remaining forms individually. — **34 additional upstream PNG blobs verified against the pinned revision; creator/licence notices included. 40 total; full-pack audit still pending.**

227. [ ] [P1] **Offline creature collection.** Accessible standalone collection grid, locked/unlocked requirements, selected companion, source credits, keyboard/touch and responsive design. Starter six implemented in candidate; native browser acceptance pending. — **Native collection and selection passed Chromium/Firefox acceptance.**

228. [x] [P1] **Starter rhythm practice.** Eight-beat guided timing with count-in, forgiving window, score and positive feedback; keyboard/touch candidate first, live mic integration separate. — **Native eight-beat timing, count-in, score and feedback passed both browsers.** — **Verified software acceptance:** Exact stable source c8eef26: native eight-target round, count-in zero XP, eight unique accepted inputs and positive score. Creature live CI 49077667777, 28 Chromium + 28 Firefox checks; acoustic acceptance separate (229/244).

229. [ ] [P1] **Real drum input adapter.** Connect actual accepted drum-hit events to shared timing matcher, distinguish demo, count-in, noise and calibration. No additional mic capture. — **Native hit path reuses accepted existing mic detector events; simulated accepted boundary and fake mic lifecycle passed both browsers. Real acoustic kit still required.**

230. [x] [P1] **Shared Flow XP and save migration.** Integrate idempotent accepted hit rewards with Flow progression; migrate isolated preview without double counting, preserve existing records and beats. — **Shared Flow 5 XP per accepted match; legacy discovery floor without double-credit, persisted XP and reload passed both browsers.** — **Verified software acceptance:** Exact stable source c8eef26: live browser CI 49077667777 passed shared 5 XP/accepted target, duplicate rejection, reload persistence, legacy discovery floor and zero double-credit; full rollback/privacy acceptance separate (243/244).

231. [ ] [P1] **Creature discovery rules.** Deterministic achievements and lesson completion unlock creatures, not random loot. All core worlds remain available; clear preview of requirements. — **Deterministic XP discovery works for six forms; lesson/achievement rules remain.** — **Expansion candidate adds alternative validated world-mission discovery for new starters; no extra Flow XP writes.**

232. [ ] [P1] **Evolution families.** Use real Tuxemon family relationships; show evolution progress, retain past forms, avoid invented canonical levels. Rockitten/Rockat/Jemuar first, other audited families later. — **Rockitten → Rockat → Jemuar implemented with explicit evolution and earlier forms retained; browser tested. Remaining families pending.** — **15 genuine evolution families encoded, with previous forms retained.**

233. [ ] [P1] **15 starter families / 45 forms target.** Curate three suitable families per world where available; use real two/three-stage families rather than inventing upstream evolutions. Audit credits before importing. — **15 evolving families, 39 evolving forms plus standalone Hydrone (40 total); original families vary in length, no fabricated forms.**

234. [ ] [P1] **Rhythm Forest collection.** Forest/earth creatures and habitat display; map to actual lessons, not arbitrary rarity. — **Four forest families; habitat filter and mission discovery candidate.**

235. [ ] [P1] **Neon City collection.** Metal/lightning creatures and rhythm challenges; link to real world IDs. — **Two metal evolution families and standalone Hydrone; habitat and missions.**

236. [ ] [P1] **Space Dome collection.** Cosmic/sky creatures, appropriate existing sprites and gentle stage feedback. — **Three sky/frost families; habitat and missions.**

237. [ ] [P1] **Volcano Stage collection.** Fire creatures and rhythm challenges; non-strobing visuals. — **Three fire/earth families; habitat and missions.**

238. [ ] [P1] **Galaxy Arena collection.** Cosmic and special milestone companions; no artificial scarcity or daily pressure. — **Three cosmic-themed families; habitat and missions.**

239. [ ] [P1] **Companion stage rendering.** Equip one unlocked creature on the existing stage; non-obstructive pixel art and bounded movement with static reduced-motion equivalent. — **Native static companion rendering on Creature Quest and optional other Playground stages; browser tested, physical visual review pending.** — **Dedicated original Creature Quest arena asset and activity-scoped renderer candidate prepared.**

240. [ ] [P1] **Creature encyclopaedia.** Name, element, world, evolution relationship, credits, discovery requirements and accessible filtering; author original BeatBox descriptions. — **40-form encyclopaedia and habitat filtering candidate.**

241. [ ] [P1] **Optional musical encounters.** Nonviolent call-and-response, lane match and rhythm challenges; friendly success/retry without losing progress. — **Musical encounter routes to existing Echo Me; no new scoring engine or reward inflation.**

242. [ ] [P1] **Navigation and release payload integration.** Add real accessible entry to home/Playground only after app lease handover; explicitly review updater allowlist, existing offline packaging and rollback before deployment. — **Native Home and Playground entry, inlined assets and existing three-file updater contract; browser navigation passed. Stable publication pending.**

243. [ ] [P1] **Creature mode regression and privacy.** Chromium/Firefox, actual timing, duplicate/invalid events, storage failure, migration, reset/export, no external requests or recordings, reduced motion and compact layouts. — **33 new deterministic and 56 native browser checks passed. Broader CI and physical/regression acceptance remain.**

244. [ ] [P1] **Lenovo acceptance and stable release.** Actual microphone and family testing, latency/performance, 60-minute soak, owner design approval, exact version and hashes, stable publication and device adoption. — **Hand off candidate to DeepSeek after full CI; no deployment yet.**

245. [ ] [P2] **Expand to all suitable Tuxemon Set 1 creatures.** Audit the complete published pack with per-monster attribution and exact licence; add only age-appropriate, useful assets. Keep payload bounded and independent of core release. — **40 selected sheets imported; remaining 114 of the original 154 not claimed audited.**


## Explore other music apps — optional open-source workstation (246–265)

Owner-requested 13 December 2026. Add a Settings → Explore other drum apps catalogue and safe local launcher for independently installed open-source tools. BeatBox remains the default boot/kiosk experience. Prioritise real acoustic microphone input; MIDI-only scoring or generic audio visualisation must be accurately labelled. All tasks below are optional P1/P2 extensions, not gift-ready P0 dependencies. No new app is claimed installed. ChatGPT owns catalogue/launcher software preparation subject to claims; DeepSeek owns reviewed Linux installation, physical C260 acceptance and release. Never sacrifice working core microphone behaviour to add optional software.

### App research, installation and acceptance

246. [ ] [P1] **Compatibility and provenance audit.** Review current upstream releases, maintenance, exact licences (including assets), build instructions, dependencies, Linux x86-64/Firefox support and microphone functionality for all eleven tools below. Pin reviewed release/commit and verify download integrity; record install size, resource requirements, known vulnerabilities, offline capability and uninstall steps. Do not install abandoned/untrusted binaries or assume README claims are working features. — **Partial:** Three upstream pins, 44 exact Git blob IDs and source sizes verified; StickLab licence text requires confirmation, other eight apps/security audit pending. [Packaging evidence](EXTERNAL-APP-PACKAGES.md); [CI 49081674357](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49081674357) passed.

247. [ ] [P1] **StickLab — rudiment coach.** [Source](https://github.com/Herby9000/sticklab), [demo](https://herby9000.github.io/sticklab/). Evaluate local self-contained browser build for 40 rudiments, tempo practice, microphone timing, speed tests and progress. Verify acoustic snare/practice-pad hits, silence, timing feedback and no external requests. Clearly distinguish onset timing from full-kit classification. — **Partial:** 20-file pinned static source downloaded and verified in CI; full licence notice and real browser/kit acceptance pending. [Packaging evidence](EXTERNAL-APP-PACKAGES.md); [CI 49081674357](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49081674357) passed.

248. [ ] [P1] **DrumCraft — acoustic tuning.** [Source](https://github.com/indjoov/drumcraft), [demo](https://indjoov.github.io/drumcraft/). Package locally and test pitch/frequency readings on snare, tom and kick near tuning lugs; compare with known test tones, document mic limits and verify offline use. — **Partial:** 13-file pinned React/Vite source and lockfile downloaded and verified; dependency audit, production build and pitch/device tests pending. [Packaging evidence](EXTERNAL-APP-PACKAGES.md); [CI 49081674357](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49081674357) passed.

249. [ ] [P1] **BeatSense — live tempo.** [Source](https://github.com/heditrigui/beatsense), [demo](https://heditrigui.github.io/beatsense/). Evaluate local microphone BPM estimation, tempo graph and metronome; compare against 60/90/120/160 BPM reference patterns and actual kit. Test startup, quiet input, tempo changes and offline operation. — **Partial:** 11-file pinned static web app including MIT licence downloaded and verified; browser/offline/tempo tests pending. [Packaging evidence](EXTERNAL-APP-PACKAGES.md); [CI 49081674357](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49081674357) passed.

250. [ ] [P1] **Friture — live audio analysis.** [Source](https://github.com/tlecomte/friture), [website](https://friture.org/). Evaluate a trusted Linux package for oscilloscope, spectrum and spectrogram using the existing capture source. Confirm low CPU/memory burden, clipping visibility, useful drum transient measurements and no persistent recording.

251. [ ] [P1] **CAVA — lightweight spectrum visualiser.** [Source](https://github.com/karlstav/cava). Evaluate packaged Linux build with actual microphone source rather than speaker monitor; use readable fullscreen presets, bounded refresh and comfortable brightness. Compare CPU/RAM with projectM; verify clean exit.

252. [ ] [P2] **fee[dB]ack — rhythm-game feasibility.** [Project](https://got-feedback.org/), [source organisation](https://github.com/got-feedback). Find the maintained playable Linux build and validate advertised acoustic microphone functionality separately from documented MIDI drum-school support. Test actual kick/snare/hat detection, lane scoring and latency; audit song/chart rights, offline dependencies and graphics requirements. If acoustic scoring is unavailable or C260 performance unacceptable, label MIDI-only/experimental or omit from ready catalogue rather than promise unsupported input.

253. [ ] [P2] **TapBeats — microphone rhythm creation.** [Source](https://github.com/msitarzewski/tapbeats). Verify which recording, onset grouping, instrument assignment and looping features actually ship; distinguish roadmap from working code. Evaluate local build, licence obligations, offline behaviour, explicit recording consent, local-only retention and deletion. Do not expose recordings or enable background capture.

254. [ ] [P2] **projectM — immersive visualisation.** [Source](https://github.com/projectM-visualizer/projectm). Evaluate a maintained Linux frontend with microphone input, GPU compatibility, bounded frame rate and safe curated presets. Exclude strobing/high-flash presets, verify comfort/reduced motion and benchmark against CAVA. Disable if it compromises audio capture or core stability.

255. [ ] [P2] **aubio — independent onset/tempo benchmark.** [Upstream](https://aubio.org/). Install reviewed CLI/library through trusted package source; compare detection methods on identical reference signals and real-kit ground truth, measuring onset latency, extra/missed events and BPM error. Keep developer tools separate from child-facing catalogue unless useful and safe.

256. [ ] [P2] **Pure Data drum transcription experiment.** [Research source](https://github.com/SMC-LAB/drumtranscription_pd). Verify dependencies and licence, isolate legacy experimental patch, compare kick/snare/hi-hat classification on labelled live input. Do not present research prototype as supported app unless it passes maintained-build and device gates.

257. [ ] [P2] **x42 Onset Trigger — audio-to-MIDI experiment.** [Upstream](https://x42-plugins.com/x42/x42-onsettrigger). Evaluate reviewed LV2 host/plugin and microphone routing; measure kick onset accuracy, latency and false triggers. Document limitations, no assumed multi-drum recognition; no changes to persistent system audio routing without reviewed rollback.

### Integration, safety and release

258. [ ] [P1] **Local optional app installer and inventory.** Separate reviewed admin maintenance from application updates. Prefer distribution-signed packages or reproducible pinned local web builds. Provide dry-run plan, dependency/disk/architecture checks, per-app availability and versions, idempotent install/uninstall and rollback. Preserve kiosk, existing data and microphone settings. No curl-to-shell, downloaded privileged scripts or arbitrary package installation from browser. — **Partial:** Dry-run and integrity-checked source staging for three apps, refusal to overwrite and rollback on staging error; actual installed inventory, wrapper packages and uninstall/reinstall still pending. [Packaging evidence](EXTERNAL-APP-PACKAGES.md); [CI 49081674357](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49081674357) passed.

259. [ ] [P1] **Settings catalogue and launch UI.** Add accessible Explore other drum apps section with icons, category (Practice / Tuning / Sound exploration / Gaming / Creativity / Engineering), purpose, input support, installed/experimental/unavailable status and explicit Open/Return controls. Disabled options explain missing dependencies; developer apps remain in parent/advanced area. Match existing design, themes, focus and native/compact layouts. No internet dependency for ordinary launch. — **Partial:** Catalogue module with 11 entries, safe defaults, five child-visible options, accessible mock-DOM controls and availability model; 47 shared deterministic assertions passed. Actual Settings integration/theme/browser acceptance pending. See [EXTERNAL-APPS.md](EXTERNAL-APPS.md), commit 14085c0.

260. [ ] [P1] **Secure local launch broker and isolation.** Implement reviewed fixed-ID allowlist mapped to exact installed local applications or local URLs, unprivileged execution and loopback-only access with origin/request validation. No arbitrary paths, URLs, shell commands, arguments or privilege escalation. Reject unknown IDs and forged requests, avoid remote links/desktop escape in child mode, preserve parent exit policy; use fixed local browser profiles and restrict third-party app access to BeatBox saves. Test malicious input, offline, unavailable app and launch failure. Keep outside current three-page updater unless separately approved. — **Partial:** Fixed-ID broker candidate with verified loopback HTTP, token checks, replay guard, persistent uncertainty marker and simulated process lifecycle; wrapper isolation, session bootstrap and physical security gates pending. [Packaging evidence](EXTERNAL-APP-PACKAGES.md); [CI 49081674357](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49081674357) passed.

261. [ ] [P1] **Microphone/audio handover.** Stop BeatBox capture/analysis and playback, pause game and preserve XP/saves before opening another app; avoid duplicate capture, audio feedback and heavy concurrent rendering. On exit/crash release other app audio, restore previous BeatBox view/focus and resume the prior mic state with clear status and retry. Test permissions, muted/denied devices, disconnects, double launch and timeouts. — **Partial:** Standalone serialized session controller, pause-before-launch, confirm-idle-before-restore, retry on uncertainty; injected host and broker still need implementation, native and physical tests. See [EXTERNAL-APPS.md](EXTERNAL-APPS.md), commit 14085c0.

262. [ ] [P1] **Kiosk return and process lifecycle.** Provide prominent Return to BeatBox and keyboard recovery, one external app at a time, track owned process only, graceful exit and safe recovery when child app crashes/hangs. Supervisor must not relaunch a competing kiosk during an authorised external session. Boot always starts BeatBox; no disabling system security or closing unrelated processes. Preserve unsaved work and existing crash recovery. — **Partial:** Explicit Return/check-session controls, one-session guard and external-exit reconciliation implemented in controller; actual process supervision, automatic exit observation and kiosk recovery pending. See [EXTERNAL-APPS.md](EXTERNAL-APPS.md), commit 14085c0.

263. [ ] [P1] **Offline, privacy, licensing and sensory review.** Test every enabled app with internet disconnected, audit unexpected requests, telemetry, permissions, recording/retention and per-app data isolation. Preserve upstream attribution and source/licence obligations; no copyrighted song bundle without permission. No credentials or private audio in repo; clear parent controls for optional recordings. Review visual comfort, audio volume, content, reduced-motion and accessibility before child-facing availability.

264. [ ] [P1] **Automated and physical C260 acceptance.** Unit/integration and native Chromium/Firefox launcher tests, plus actual Lenovo install/open/exit/reopen of each enabled app. Record exact versions/hashes, startup time, CPU/RSS/RAM/swap, latency and missed/extra hits using same reference input; test all apps sequentially and 60-minute stability of selected apps. Verify no persistent regression to core BeatBox, update/rollback and boot. Real microphone evidence required for acoustic-input claims; publish supported/experimental/not-suitable matrix with explicit limitations.

265. [ ] [P1] **Document, release and verify installed catalogue.** Record installation commands, dependencies, licences, source pins, measured results, screenshots, parent quick-start, rollback and offline recovery instructions. Release owner reviews and applies separately maintained local launcher/install changes, publishes verified BeatBox UI via existing allowlisted update channel and confirms actual Lenovo adoption. Only mark individual apps complete with installation and acceptance evidence; defer unsuitable experiments rather than delay gift-ready core release.


## Release gate

A gift-ready release requires all P0 tasks and the core P1 real-device acceptance checks, not every optional feature. The whole-app design quality gate (tasks 174–200) requires actual before/after visual evidence and owner design acceptance; passing code tests alone is not visual acceptance. Record exceptions, actual results and unresolved issues. Do not delay the working gift for P2 additions. Keep a stable working release before adding experimental features.

## Sources

- [Current implementation and limits](../README.md)
- [Linux installer](../setup-linux.sh) and [preflight](../verify-linux.sh)
- [Browser application](../index.html)
- [Original build plan](BUILD-PLAN.md)
- [Hardware research](HARDWARE-RESEARCH.md)
