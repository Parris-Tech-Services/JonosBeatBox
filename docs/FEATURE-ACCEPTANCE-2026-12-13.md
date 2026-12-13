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
