# Jono's BeatBox — code review and technical improvement findings

**Status:** review only, nothing implemented · **Created:** 2026-12-07 · **Reviewed commit:** `c772cfe`
**Target machine:** Lenovo C260 AIO (Celeron J1800/J1900, 2–8 GB DDR3L, 19.5″ 1366×768, mechanical HDD)

## How this relates to `MASTER-BACKLOG.md`

**[`MASTER-BACKLOG.md`](MASTER-BACKLOG.md) is the single planning source of truth.** It holds the
145 stable task IDs that decide scope and release gating. This document is the *evidence base*
behind those decisions: it is the result of reading `index.html`, `setup-linux.sh` and
`verify-linux.sh` line by line and measuring what the code actually does, rather than listing
categories of work.

- **Findings 1–96** below are technical findings. Most map to an existing master-backlog ID
  (noted per item); they exist to tell whoever does that task *what is wrong and how to prove it is fixed*.
- **10 findings were not covered by any of the 145 tasks.** Those have been appended to
  `MASTER-BACKLOG.md` as IDs **146–155**, so no work is lost and no IDs are renumbered.
- Nothing here authorises change to the C260, the installer or the disk. Effort codes:
  S < 1 h, M ≈ half a day, L ≥ a day.

The most important finding is not in a category — it is that **the app treats "how loud is it now"
as "was there a hit", sampled only once per rendered frame.** That single design choice is why the
rhythm game cannot be trusted yet (findings 1, 4, 23).

---

## 0. Ground truth: what exists today

| File | Role |
| --- | --- |
| `index.html` | The whole application: 7 visual modes, mic capture, rhythm game, settings persistence. Single file, Canvas2D. |
| `setup-linux.sh` | Installer: creates `jono`, deploys to `/opt/jonos-beatbox`, embedded `launch.py` localhost server, autostart, wallpaper, hostname, optional autologin. |
| `verify-linux.sh` | Read-only preflight: `bash -n`, extracts and parses the three embedded payloads, checks localhost binding. |
| `Launch-BeatBox.cmd` | Windows fallback launcher (superseded by Linux build). |
| `docs/HARDWARE-RESEARCH.md`, `docs/BUILD-PLAN.md` | Research and plan. |
| `assets/Jonos-BeatBox-Wallpaper.png` | Personalised artwork (not currently used by the installer, which embeds a generated SVG). |

### Comparables and what to steal from each

| Software | What it does | What we should take |
| --- | --- | --- |
| [aubio](https://aubio.org/manual/latest/) | Onset detection, tempo tracking, beat detection, pitch; C library with Python bindings and Debian/Ubuntu packages | Proven onset/beat algorithms instead of the current RMS-derivative heuristic (items 2, 3, 23) |
| [projectM](https://github.com/projectM-visualizer/projectm) | Cross-platform Milkdrop-compatible visualiser, OpenGL-based | GPU-side rendering and shader-driven visuals for the "grown-up" visual mode (items 16, 95) |
| Hydrogen / DrumGizmo | Linux drum machine and sampler | Per-drum voice separation and explicit kit mapping (item 5) |
| Perfect Ear and similar rhythm trainers | Gamified timing practice on phones | Tolerance levels, streaks and gentle feedback (items 24, 32, 34) |
| Kiosk stacks (`cage`, `unclutter`, Chromium `--kiosk`) | Purpose-built kiosk display | Cursor hiding, blanking suppression, crash restart (items 46–48, 93) |

---

## A. Signal accuracy — the core defect

The app currently treats "how loud is it right now" as "was there a hit". That is why the
rhythm game cannot be trusted and why fast playing feels ignored.

1. **Move onset analysis into an `AudioWorklet` (audio-rate), not the render loop.** `index.html:44` polls the analyser once per animation frame, and it is capped to 32–40 ms per frame, so every hit is quantised to 25–31 fps and a transient that rises and falls between two frames is missed entirely. *Effort: L. Done when:* onset timestamps resolve to ≤ 5 ms against a synthetic click track.
2. **Replace the RMS-derivative detector with spectral flux.** `index.html:39` triggers on `raw - lastLevel > max(.008, threshold * .15)`. Spectral flux (sum of positive log-magnitude differences between frames) is the standard onset function and is what aubio implements. *Effort: M. Done when:* ghost notes at *pp* are detected at the same rate as a human tapping the test pattern.
3. **Adaptive threshold instead of a hand-tuned baseline.** `index.html:39` uses `baseline * 1.7`. Replace with a rolling median + k·MAD over ~1.5 s so detection survives room changes, speaker volume and the location of the kit relative to the AIO. *Effort: S. Done when:* detection rate is stable across three room/volume configurations.
4. **Replace the fixed 95 ms refractory.** `index.html:28` refuses any hit within 95 ms of the previous one. At 160 BPM, sixteenth notes are 93.75 ms apart, so fast rolls and ghost notes are silently dropped. Use ~40–50 ms plus amplitude-gated suppression. *Effort: S. Done when:* a 32nd-note roll is counted completely.
5. **Per-band onset mapping — know *what* was hit.** Low (kick, ≤ 120 Hz), snare (150–250 Hz body + 1–4 kHz noise), toms (80–250 Hz sweeps), hats/cymbals (> 6 kHz). This single change unlocks items 26–27 and most of the fun. *Effort: M. Done when:* kick/snare/hat are classified correctly on ≥ 90 % of a recorded 30-hit test set.
6. **Raise `fftSize` for the visual spectrum.** `index.html:26` sets 1024 → ~43 Hz per bin at 44.1 kHz, so the kick drum occupies about one bin. Use 2048 for the display spectrum (~21.5 Hz/bin) and a separate short buffer for onset latency. *Effort: S. Done when:* kick and bass guitar are visually distinguishable.
7. **Fix the band mapping to cover the full spectrum.** `index.html:39` maps bands across `2 * 190^(i/32)`, i.e. roughly bins 2–346 of 512, wasting the top third and crowding everything below 200 Hz. Use mel or ERB spacing across 0–8 kHz. *Effort: S. Done when:* cymbal transients drive the top bands.
8. **Input device enumeration and selection.** The C260 has one built-in mic, but a USB mic is the cheapest real upgrade; the app should list devices and let the parent pick one, remembering the choice. *Effort: S. Done when:* plugging in a USB mic is a selectable source.
9. **Mic level meter and clipping indicator.** There is currently no visible feedback about input level, so "it stopped reacting" (clipping) is indistinguishable from "it crashed". *Effort: S. Done when:* a red clip indicator appears when the input hits full scale.
10. **Room calibration wizard.** Three seconds of "stay quiet" to measure the noise floor, then a suggested sensitivity, replacing the raw 0.5–6 slider as the *primary* control. *Effort: M. Done when:* a non-technical user can set up the app without understanding "sensitivity".
11. **Latency offset calibration for rhythm scoring.** Browser capture plus ALSA/PipeWire adds tens of milliseconds; without an offset every hit scores systematically early or late. Add a one-time calibration (tap along to a click, measure the bias). *Effort: M. Done when:* a steady tap at the metronome scores "on time".
12. **Optional local capture of 10 s of input** (opt-in, never uploaded) so detection can be debugged against real drums rather than simulation. *Effort: S. Done when:* a WAV of the kit can be exported for analysis.

---

## B. Visualiser performance and image quality on Bay Trail

13. **Adaptive quality controller.** `index.html:44` hard-caps to 25 fps in `lite` mode. Instead measure frame time and shed effect cost (fewer particles, fewer bands, no glow) to hold a steady 30 fps. A steady 30 beats a stuttering 25. *Effort: M.*
14. **Stop the `lite` mode blurring the image.** `index.html:34` renders at 0.75 × devicePixelRatio and CSS-stretches it, so the 1366×768 panel shows an upscaled soft image on the gift device. Render at native size and buy the performance back via items 15–17. *Effort: S.*
15. **Eliminate per-frame string allocation.** `index.html:37` builds an `hsla()`/`rgba()` string per band per frame — well over a thousand strings per second — which produces GC pauses on a two-core CPU. Precompute a palette lookup table whenever settings change. *Effort: S.*
16. **Move the heavy drawing to WebGL.** Bars, matrix and rings are thousands of `fillRect` calls per frame, all CPU-bound; Bay Trail's Gen7 GPU is idle. Instanced quads offload the whole stage. *Effort: L.*
17. **Pre-render static layers** (scale, grid, target rings) to an offscreen canvas and blit them, redrawing only the moving parts. *Effort: M.*
18. **Avoid layout thrash in the render path** — cache the canvas rect rather than re-measuring inside `render`. *Effort: S.*
19. **FPS and dropped-frame HUD** behind a toggle key so performance can be judged on the real machine, not guessed. *Effort: S.*
20. **Respect `prefers-reduced-motion`** and add a "calm" render mode with slow fades and no strobing (pairs with item 71). *Effort: S.*
21. **Curated palettes.** Replace/extend rainbow/ocean/fire with 3–4 designed palettes that look good on a cheap TN panel; keep "My colours". *Effort: S.*
22. **Make peak decay frame-rate independent.** `index.html:42` decays peaks by a fixed 0.012 per frame, so decay speed changes with fps. *Effort: S.*

---

## C. Practice and gameplay — what makes it worth keeping

23. **Auto tempo estimation from Jono's own playing** (aubio-style beat tracking). Today `index.html:28` scores against a fixed slider tempo; if he plays at 84 BPM and the slider says 90, everything scores "Keep practising". This is the biggest single gameplay fix. *Effort: L.*
24. **Score consistency (inter-onset jitter) rather than grid match** for the default game, so no external metronome is required and any tempo works. *Effort: M.*
25. **Optional metronome click** synthesised with a Web Audio oscillator — no audio files, no storage, and it teaches tempo. Must default to low volume or headphones (see item 26). *Effort: S.*
26. **Feedback-loop guard.** The built-in speakers are picked up by the built-in mic, so the visualiser reacts to its own output. Detect the situation and offer headphones / low-volume mode; explain it in the guide. *Effort: S.*
27. **"Drum zone" visual mode:** colour the screen edges or a ring segment by which drum was hit (kick/snare/toms/cymbals). Cheapest, most delightful feature in this list, and it depends on item 5. *Effort: M.*
28. **Persist progress.** `index.html:18` persists only settings. Add best streak, longest session, total hits, personal best per mode. *Effort: S.*
29. **Session summary screen** on exit: hits, best streak, favourite mode. *Effort: S.*
30. **Named presets** so Jono can save "my setting" and get back to it in one tap. *Effort: S.*
31. **Hit-history ribbon** showing the last ~8 seconds of hits as a scrolling strip — makes progress visible and is genuinely useful practice feedback. *Effort: M.*
32. **Gentle progression** — no fail states, no timers that punish; unlocks are cosmetic. A ten-year-old's present should never feel like homework. *Effort: S.*
33. **Replay his own hit pattern** as a light show, from the session history (no audio recording involved). *Effort: M.*
34. **Tolerance levels** (easy / medium / hard) on the rhythm game instead of the single ±160 ms window at `index.html:28`. *Effort: S.*

---

## D. Audio plumbing and first-hit latency

35. **Disable source suspend-on-idle.** This is the highest-risk "feels broken" issue: when the mic input is idle, PipeWire/PulseAudio suspends the node, and the first hit after silence is delayed or dropped entirely. Configure it off in the installer. *Effort: S. Done when:* a hit after 60 s of silence responds identically to one during continuous play.
36. **Pin the default source** to the built-in mic at login (`pactl set-default-source`), so it does not drift. *Effort: S.*
37. **Disable OS-level processing** (echo-cancel, AGC, noise suppression) for the BeatBox source, not just in the `getUserMedia` constraints at `index.html:26` — the daemon can process the stream regardless of what the page asks for. *Effort: M.*
38. **Lower the audio quantum** for the BeatBox session only (~256 samples) to cut capture latency. *Effort: S.*
39. **Verify `jono` is in the `audio` group** and document why. *Effort: S.*
40. **Record a measured baseline** (`arecord -f cd -d 5`, `pw-top`) into the preflight report so latency regressions are detectable. *Effort: S.*
41. **Hotplug recovery** — `index.html:26` stops on `onended`; extend to auto-reconnect to the same or next available device. *Effort: S.*
42. **Recommend one optional hardware purchase:** a USB mic or small USB sound card ($15–25). It is the only cheap change that materially improves detection. *Effort: S.*

---

## E. Kiosk robustness (Firefox)

43. **Ship a tuned Firefox profile.** `index.html`'s launcher (`setup-linux.sh:70`) creates an *empty* profile directory, so nothing is configured. Add a `user.js` with the kiosk prefs. *Effort: M.*
44. **Auto-grant microphone permission inside that profile only** (`media.navigator.permission.disabled`), because a child cannot click "Allow" if the profile is ever recreated. *Effort: S.*
45. **Suppress Firefox update, first-run and session-restore UI.** An "update available" or "restore session?" prompt on Christmas morning is a real failure mode in kiosk mode. *Effort: M.*
46. **Hide the mouse cursor after 2 s** (`unclutter`); a stray arrow over the visualiser reads as a bug. *Effort: S.*
47. **Disable screen blanking, DPMS and sleep** while BeatBox runs (`xset s off -dpms s noblank`, xfce4-power-manager). Otherwise the C260 blanks mid-practice. *Effort: S.*
48. **Supervise with a systemd user unit** (`Restart=always`) instead of the one-shot child process at `setup-linux.sh:79–87`, so a browser crash self-heals in seconds. *Effort: M.*
49. **Parent exit gesture + PIN** — hold a corner for 3 s, then PIN — so Alt+F4 is not the only escape and Jono cannot wander into the desktop. *Effort: M.*
50. **Handle a busy port 8765 gracefully** — `setup-linux.sh:74–76` currently exits with a message a child cannot act on; retry on a free port instead. *Effort: S.*

---

## F. OS tuning for an HDD and 4 GB of RAM

51. **zram swap** (`zram-tools`) — keeps swapping in RAM instead of thrashing the spinning disk. *Effort: S.*
52. **earlyoom** — prevents the low-RAM death spiral; kills Firefox early and lets the supervisor restart it. *Effort: S.*
53. **`noatime` on `/`** to cut needless HDD writes. *Effort: S.*
54. **Cap journald** (`SystemMaxUse=100M`) to stop logs growing on a slow disk. *Effort: S.*
55. **CPU governor `performance` on AC** — Bay Trail drops clocks aggressively and the visualiser needs sustained speed. *Effort: S.*
56. **Trim Xfce** — compositing off (already at `setup-linux.sh:113`), animations off, panel extras removed. *Effort: S.*
57. **Disable unused services** (Bluetooth, ModemManager, CUPS, avahi) for faster boot and fewer wakeups. *Effort: S.*
58. **SMART health check** — the docs promise HDD health monitoring but no code performs it. Add `smartctl -H` to the preflight report. *Effort: S.*
59. **Boot-time baseline** (`systemd-analyze blame`) and trim (GRUB timeout, unnecessary initramfs modules). *Effort: S.*
60. **Document the SSD upgrade** with the concrete win: a $30 2.5″ SATA SSD beats every software optimisation in this section combined. *Effort: S.*

---

## G. Installer engineering

61. **`--dry-run` and `--verbose`.** Show every action before doing it. *Effort: M.*
62. **Log everything** to `/var/log/jonos-beatbox-setup.log`. *Effort: S.*
63. **`uninstall-linux.sh`** — full rollback of files, autostart, autologin and hostname. Only hostname/hosts originals are preserved today (`setup-linux.sh:160–165`). *Effort: M.*
64. **Non-interactive account creation.** `setup-linux.sh:34` calls `adduser`, which prompts twice mid-script; use `--disabled-password` with an optional PIN. *Effort: S.*
65. **Hardware and environment preflight** before doing anything: RAM ≥ 3 GB, ≥ 5 GB free, X11 session, Mint version, package availability. *Effort: M.*
66. **`DEBIAN_FRONTEND=noninteractive`** and deliberate `--no-install-recommends` for the apt calls at `setup-linux.sh:37–40`. *Effort: S.*
67. **Idempotency audit** with a version stamp in `/opt/jonos-beatbox`, so a re-run is a clean no-op. *Effort: M.*
68. **`--update` mode** that refreshes only the app payload and restarts the session, without touching account or hostname. *Effort: M.*
69. **Capture installer output into the report** so a failure on the C260 is diagnosable without a screen share. *Effort: S.*
70. **Stamp the installed git SHA** and show it in-app (and in the report). *Effort: S.*

---

## H. Safety and child-safety

71. **Flash-rate limiter below 3 flashes per second** (WCAG 2.3.1). A loud drum kit driving full-screen flashing is the highest-risk combination in this entire project; this is not optional polish. *Effort: M.*
72. **Volume and brightness ceilings**, parent-adjustable. *Effort: S.*
73. **A visible way to stop** that a child can find — not just Alt+F4. *Effort: S.*
74. **Make the privacy promise visible:** no recording, no network, no telemetry — state it in the UI and on the printed sheet. *Effort: S.*
75. **Parent PIN** covering settings changes and kiosk exit (extends item 49). *Effort: M.*
76. **Photosensitivity note and a hold-to-pause key** in the printed instructions. *Effort: S.*

---

## I. Testing and CI

77. **Replace the "14 simulated rendering tests" claim with real, checked-in tests.** They do not exist in this repository; only `verify-linux.sh` does. *Effort: M.*
78. **GitHub Actions:** `shellcheck` on both scripts, `verify-linux.sh`, HTML/JS syntax check, and a headless demo-mode smoke test asserting frames advance and all seven modes render. *Effort: M.*
79. **Synthetic click-track harness** (item 12's WAV fed through a fake device) asserting onset count and timing — the only way to test the rhythm game without the real drums. *Effort: L.*
80. **Golden-image screenshots per mode** for visual regression. *Effort: M.*
81. **`docs/ACCEPTANCE.md`** — a manual checklist for the real machine with pass/fail boxes. *Effort: S.*
82. **Cold-boot definition:** powered off → running, and first hit registers within N seconds. *Effort: S.*
83. **30-minute soak script** sampling memory and fps into a CSV. *Effort: S.*
84. **Keep the honest limitations section** in the docs — it is already a strength; extend it as features land. *Effort: S.*

---

## J. Deliverable and gift presentation

85. **Printed one-page guide for Jono** — large type, four steps, no jargon. *Effort: S.*
86. **Recovery path** — a parent-run "repair BeatBox" entry that reinstalls the app without reinstalling Mint. *Effort: M.*
87. **Use the real artwork.** `assets/Jonos-BeatBox-Wallpaper.png` exists but the installer embeds a generated SVG (`setup-linux.sh:117–126`); make the PNG the default. *Effort: S.*
88. **Plymouth boot animation and LightDM greeter theming** — the remaining "still to prepare" items. *Effort: M.*
89. **Factory reset** in the parent area. *Effort: S.*
90. **Box card** with build date, repo link and a handwritten line. *Effort: S.*

---

## K. Future and optional

91. **Custom ISO (Cubic) only if a second BeatBox machine appears.** With one machine, base Mint plus this installer is strictly better: same result, less to maintain, and it keeps normal Mint updates working. Revisit only for a batch. *Effort: L.*
92. **Ventoy on the 120 GB drive** once Mint is installed — run `Ventoy2Disk.sh` from the C260 to turn it into a multi-boot toolkit (Mint, GParted, memtest, rescue). *Effort: S.*
93. **Native kiosk shell** (WebKitGTK/Cog or `cage`) to drop the browser entirely if Firefox proves flaky on this hardware. *Effort: L.*
94. **USB-MIDI piezo triggers** for true per-drum detection — the "proper instrument" version if he outgrows the mic. *Effort: L.*
95. **projectM/Milkdrop shader packs** as an alternative adult visual mode. *Effort: M.*
96. **Second-screen output** for a projector or TV. *Effort: M.*

---

## Suggested order of work

Cross-referenced against [`MASTER-BACKLOG.md`](MASTER-BACKLOG.md) IDs. These decide whether the
gift works on the day; each line is a finding above mapped to the task that should carry it.

| Order | Action | Master ID | Finding |
| --- | --- | --- | --- |
| 1 | Disable audio source suspend-on-idle | **147** (new) | 35 |
| 2 | Stop the screen blanking mid-practice | 30 | 47 |
| 3 | Scoped mic auto-grant + suppress browser update prompts | 25 / **150** (new) | 44, 45 |
| 4 | Remove the 95 ms refractory | 68 | 4 |
| 5 | Audio-rate onset detection | 56 | 1 |
| 6 | Stop the `lite` blur | 55 | 14 |
| 7 | Crash self-healing supervisor | 23 | 48 |
| 8 | Score against his tempo, not a slider | 88, 89 | 23 |
| 9 | Hard flash-rate ceiling (< 3 Hz) | **154** (new) | 71 |
| 10 | Real artwork + printed guide | 37, 134 | 87, 85 |

Everything in sections F–I can ship between Christmas and New Year.

---

## Sources

- aubio — onset detection, tempo tracking and beat detection documentation: <https://aubio.org/manual/latest/>
- projectM — cross-platform, Milkdrop-compatible visualisation library: <https://github.com/projectM-visualizer/projectm>
- Ventoy non-destructive installation requirements: <https://www.ventoy.net/en/doc_non_destructive.html>
- Linux Mint 22.3 "Zena" (current recommended release): <https://linuxmint.com/download.php>
