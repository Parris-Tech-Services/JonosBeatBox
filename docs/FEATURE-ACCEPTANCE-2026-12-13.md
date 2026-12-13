# Feature acceptance — 13 December 2026

Real Chromium (Playwright, system Google Chrome) and deterministic suites.

| Area | Command | Result |
|---|---|---|
| Adventure and arcade journey | `node tests/arcade-journey.cjs chromium` | **PASS**: 5 games, retries, 15 missions, 45 stars, reload, reward and reset |
| App behaviour | `node tests/app-behaviour.test.mjs` | **114 passed, 0 failed** |
| Flow engine | `node tests/flow.test.cjs` | **1,769 checks passed** |
| Flow HUD | `node tests/flow-hud.test.cjs` | **573 checks passed** |
| Flow rewards | `node tests/flow-rewards.test.cjs` | **212 checks passed** |
| Flow world layers | `node tests/flow-world-layers.test.cjs` | **20,234 assertions passed** |
| Playground | `node tools/test-playground.cjs` | **78 checks passed** |

The older browser-smoke helper could not complete in this headless macOS Chrome environment (GPU/EGL startup and a hanging desk click). That is a test-harness limitation, not evidence that the Lenovo app fails; the physical Lenovo checks are recorded separately.

## Physical Lenovo checks

- Free Play: standard grey stage, rainbow bars, **Mic on · listening**, hits registering.
- Adventure: **Rhythm Forest · Warm up** title, Gentle Flow, forest artwork.
- Cheat menu: 15/15 missions, 3 stars on all three layers.
- Crash recovery: killing Firefox relaunched the kiosk within ten seconds.
- Lock screen: disabled after light-locker produced a black screen; microphone restored.
- Capture gain guarded at 32 (+6.75 dB).

## Fast-roll detector check (205)

The 140 ms refractory collapsed a 160 BPM sixteenth-note roll to roughly every other onset. Both the inline detector and `audio-detector.js` now use a **90 ms** refractory, which follows the roll without double-triggering. A deterministic fixture asserts **20–23 accepted hits** over the 2-second roll. Full BeatBox CI run **49081105385** passed Chromium, Firefox, P0 and stable-payload checks; stable sequence **34** was published from `445d358` (release `57f2663`) and deployed to the Lenovo. Real-kit roll acceptance remains open.

## Onset calibration after the roll fix

`node tools/test-onset-calibration.cjs` passed its full gate after the 90 ms change: the primary profile matched **145/145** expected onsets with **0 extras** and 113 within 12 ms; the experimental profile also matched 145/145 with 0 extras. This is emulator evidence, not real-kit recognition.

## Hidden-page Flow pause (220)

Free Play now calls `flow.pause()` before releasing the microphone when the page becomes hidden, and `flow.resume()` on return. Hiding or switching tabs therefore cannot manufacture a timeout or discard a legitimate streak. Full BeatBox CI **49081674498** passed; stable sequence **35** was published from `9aef741` (release `bc517fa`) and deployed to the Lenovo.
