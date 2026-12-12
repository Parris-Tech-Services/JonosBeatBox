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
