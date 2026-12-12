# Drum Studio — implementation and integration handoff

## 12 December 2026 — updated implementation

Commit b58987fc6c8ef6b058638a83edbc7a13ae1d349b replaces the standalone prototype with a browser-tested studio. The installed main app is untouched. The exact tested local Git blob 6aafe67eb89aa9573aa7a761b166d3a82ef3ff72 matches the GitHub readback; SHA-256 9a9782680cb833a225073a477f75f88678f72bad85bf7ac8f43ab4a95b2ef1a5.

Features: Free Play link (requires main app), Drum Tutor, Beat Creator, persistent theme and one custom beat, seven original exercises including singles/doubles/paradiddle with R/L labels, scrolling five-line staff-style symbols or colour lanes, 40–160 BPM, four-beat count-in, pause/restart/loop, 6×16 step editor, optional synthetic guide sounds, keyboard/tap timing feedback and fullscreen control. Canvas rendering capped at 25 FPS. No microphone recording, network requests or copyrighted song assets. Simplified notation is not fully engraved percussion sheet music; flag/duration representation is approximate, rests and multi-voice notation remain open.

### Browser evidence

Headless Chromium + Playwright ran the exact local HTML bytes using page.set_content (normal file:// and localhost navigation blocked by environment policy). localStorage was a fixture restored into fresh pages; actual persistent storage in Firefox/kiosk must still be verified. Assertions passed for: seven patterns, canvas and lane view, both themes and theme restoration from fixture, paradiddle hand sequence, loop bounds, advancing and paused clock, 96 editor buttons, creation/toggling, saving/restoring custom pattern with fixture, clearing, mode switching, tap timing, one-bar end, audio context running and scheduled-node cleanup, 390px width without document overflow, no external requests and no page JS exceptions. Screenshots visually checked at 1366×768. Audible acoustic response, fullscreen actual presentation, real Firefox storage, long-run CPU/memory, and Lenovo acceptance are not claimed.

Tasks 90/91/92 remain PARTIAL until integration/physical acceptance. Main app theme, mic timing, correct notation and learning-mode wait remain outstanding. Do not duplicate the prototype.

### Integration order (DeepSeek, owner of app:index)

1. Reconcile current audio detector and PR #1; preserve all existing visualiser modes.
2. Package drum-tutor.html alongside index.html in each offline installer, update and rollback path. Explicitly permit /drum-tutor.html in local server allowlist. Retain restrictive CSP (inline script/style permitted as currently required; no external requests). Add Free Play / Drum Tutor / Beat Creator navigation and main visualiser theme toggle. Use beatbox-theme-v1 for theme preference; check both modes in Firefox kiosk. Maintain exact-file manifest.
3. Reuse calibrated detector for timing-only microphone scoring, with measured capture latency. Disable guide sounds during microphone scoring unless verified isolated; do not infer individual drum identity. Add actual musical durations, rests, beams, barlines, proper percussion clef, graded exercises and optional wait mode; use original/authorised music only.
4. Verify physical Lenovo: play/pause, staff/lanes, editor playback, storage across cold boot, offline navigation, theme contrast, fullscreen recovery, latency and 60-minute soak. Check bounded long-session timing history, avoid unnecessary DOM updates and confirm render cost. Run acceptance report and verify deployed bytes.
5. Record test evidence and update original stable task IDs; do not mark tasks complete based on the browser fixture alone.

## Piano sources and previous handoff

# Drum Tutor and appearance handoff

Owner request, 12 December 2026. Standalone prototype in `drum-tutor.html`, independent of the active app:index lease. Implements persistent light/dark toggle, horizontal scrolling simplified percussion notation and colour lanes, original four practice patterns, tempo 40–160 BPM, count-in, loop, pause/restart, optional synthetic guide tones and keyboard/tap timing feedback. No network or microphone capture. Rendering capped at 25 FPS and pauses when hidden. Formal percussion staff engraving, microphone scoring and main app integration remain open. 14 deterministic checks ran against the same four model functions embedded in the page (not browser/physical tests).

## Piano project source

- https://github.com/Parris-Tech-Services/ParrisPiano/blob/main/cvp_tutor/piano_roll.py — time to horizontal position (120 px/s), note rectangles, expected-note highlighting, ensure_time_visible.
- https://github.com/Parris-Tech-Services/ParrisPiano/blob/main/cvp_tutor/playback.py — monotonic timed playback, tempo and loop bounds.
- https://github.com/Parris-Tech-Services/ParrisPiano/blob/main/cvp_tutor/README.md — wait mode, tempo, MIDI input and track selection. Score view currently opens a PDF externally, not a scrolling engraved score.

## Integration owner (DeepSeek / Codex)

1. Preserve PR #1 audio detector integration and the current live app claim. Claim app:index and installer resources before changes. Add a clearly visible Dark/Light toggle to the main visualiser, using CSS variables for all surfaces, text, focus, controls, canvas background/labels; share the localStorage key beatbox-theme-v1. Default dark, persist on reboot. Ensure all visual modes have legible light and dark variants, including fullscreen and reduced motion.
2. Add Drum Tutor entry to main UI, and package drum-tutor.html in every installer/update path. Current launcher whitelists only / and /index.html; explicitly allow /drum-tutor.html and copy it into /opt/jonos-beatbox or inline the implementation. No broad directory serving. Provide a return to visualiser and fullscreen recovery path. Test offline.
3. Replace keyboard-only timing input with calibrated detector onset events, sharing a single monotonic clock; compensate actual capture/visual latency. Microphone is timing-only unless per-instrument accuracy is measured; simultaneous events count as one timing target. Do not claim correct drum identity from broad bands. Add original rudiments (singles/doubles/paradiddles with R/L labels), graded grooves, section loops and optional MIDI per task 97. Add true percussion staff notation, durations, rests, barlines, accents and optional falling-note view; optional tutor wait mode. Support authorised local MIDI drum files later, with no copyrighted song bundle.
4. Add tests for theme contrast/persistence, scrolling tempo/loop accuracy, pause/resume, guide tone scheduling, calibration, early/late, offline assets, performance and physical acoustic acceptance. Guide tones played through speakers can trigger the microphone: default off during mic scoring; use headphones or measured isolation. Verify Lenovo at native resolution, light/dark, quiet room, real drums, 60-minute soak. Keep other agents' claims untouched.

Canonical tasks 90 and 92 are PARTIAL; task 83 contrast and task 89 timing remain open. Do not mark completed on prototype evidence alone.


## 13 December 2026 — live mic feedback and drum-family estimate (candidate)

Free Play now starts its local microphone automatically by default, including after returning from Drum Studio. `?automic=0` is a diagnostics opt-out. Drum Studio has visible mic controls and status, a short quiet-room calibration, local transient detection, and live coach text for detected hits. Detected hits pulse the corresponding low/mid/high kit lane in neon colours and are fed into the existing timing coach while a lesson is playing. The new Free Play **Neon Drum ID · estimate** mode shows the virtual kit and pulses the likely kick/low, snare/mid, or cymbal/hat family. Audio is analysed in memory and is not recorded or uploaded.

These are broad spectral estimates from one room microphone, not reliable identification of every individual drum. The categorical labels, sensitivity and false-hit behaviour still need physical checks against kick, snare, toms and cymbals at normal playing distance. Do not report exact-drum recognition or hardware acceptance as complete.

Candidate evidence: `node --test tests/app-behaviour.test.mjs` → 114/114; Node syntax checks passed for both pages; headless Chrome smoke passed for Free Play version/About, default microphone configuration, Drum ID option, Studio mic controls, kick-family feedback and Studio mode switching. The existing Playwright Python emulator could not run in this Mac environment because its Python `playwright` module is absent. No acoustic playback was performed for this update. Lenovo deployment remains with the physical owner.
