# Optional music applications — packaging and broker candidate

Partial tasks 246–249, 258 and 260. No third-party app is installed or enabled on Lenovo. No live launcher, existing application pages or stable release changed. The release owner must review the remaining security and device gates.

## Pinned source inventory

| App | Immutable upstream source | Files / raw bytes | Build / licence |
| --- | --- | --- | --- |
| StickLab | [3b861269](https://github.com/Herby9000/sticklab/tree/3b861269e9dba9020de07d244f49da9e8b349793) | 20 / 319636 | Static JS/CSS; upstream README states MIT © Herby but no standalone full licence text was found at this pin; obtain/confirm full licence notice before redistributing. |
| BeatSense | [431e64f7](https://github.com/heditrigui/beatsense/tree/431e64f7c9ee8e37661be8dec00fec734f995003) | 11 / 98799 | Static docs/ web app; full MIT LICENSE included. |
| DrumCraft | [ba55a44b](https://github.com/indjoov/drumcraft/tree/ba55a44b7c295aa387bf63b46fe31a734c17ad71) | 13 / 162984 | React/Vite source and lockfile; full MIT LICENSE included. Requires reviewed dependency audit and production build, not merely static copy. |

All 44 exact Git blob IDs in tools/external-app-install.py were checked programmatically against the pinned upstream Git trees. Byte counts are source assets, not installed footprint or memory use. The remaining eight tools and full dependency/asset licence/security audit are still open under task 246. Upstream microphone feature claims are not C260 measurements.

## Staging (ordinary user, explicit new destination)

```sh
python3 tools/external-app-install.py sticklab
python3 tools/external-app-install.py beatsense
python3 tools/external-app-install.py drumcraft
# Network-capable staging, after review:
python3 tools/external-app-install.py sticklab --stage /path/to/existing-parent/sticklab-stage
python3 tools/external-app-install.py beatsense --stage /path/to/existing-parent/beatsense-stage
python3 tools/external-app-install.py drumcraft --stage /path/to/existing-parent/drumcraft-stage
```

The default is a read-only plan. Explicit staging checks x86-64, refuses root and existing destinations, checks free space, downloads only fixed HTTPS URLs (no redirects), validates every Git blob ID, records SHA-256, and removes partial destination on failure. No package scripts, browser, shell or privileged installer run. Stage manifest is **not** readiness or permission to enable. Remove only the verified disposable staging directory to undo staging. Idempotent reinstall, installed version inventory and rollback are still to implement for actual machine installs.

StickLab source includes local app modules and PWA cache shell. BeatSense has local JS files, links to upstream Android/source pages, and HTTPS-only service worker registration; local loopback serving still works without that worker when offline. DrumCraft's Vite config uses /drumcraft/ base; build in isolated developer environment with compatible Node, review npm lockfile/dependency vulnerabilities and licences, use npm ci --ignore-scripts (if viable), then reviewed local Vite build with correct base. Do not run package scripts as root or on the kiosk. Verify output and runtime network trace. No build or live third-party code execution performed in this slice.

## Broker candidate

tools/external-app-broker.py supplies a fixed-ID unprivileged process adapter, trusted root-owned wrapper/readiness-file lookup, serialized single-app state, bounded operation replay journal, persistent uncertainty marker and fixed POST-only routes. HTTP mixin checks loopback client, exact origin/host, per-session secret header, JSON size/content, duplicate fields and unknown IDs. Status returns unknown on uncertain spawn/restart and never resumes audio from a stale operation receipt. Only an owned process leader may receive a graceful terminate request; it must supervise all descendants. No arbitrary command, URL, path, shell argument or parent-only application available through these routes.

This is NOT a complete sandbox. Before deployment, implement reviewed root-owned wrappers, dedicated origin/profile per app, restrictive local static serving, no external navigation/network or access to BeatBox saves, parent controls, process-tree supervision (including escaped descendants), secure per-session token injection, origin validation across all routes, host audio pause/restore, and proper launcher restart/exit recovery. Marker must reside in a trusted kiosk-owned private directory; on unclean restart retain it until the device owner verifies no external processes/audio remain. In-memory operation journal is bounded and scoped to a fresh authenticated session; no automatic reuse across restart. Do not enable any app before these checks and real device approval. Existing updater must remain app-only.

## Reproduce

```sh
python3 tools/test-external-apps.py
node modules/external-apps.js --self-test
```

The isolated [CI run 49081591706](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49081591706) passed the Python fixtures and JS catalogue suite. Initial fixture expected 10 rather than 11 BeatSense files (licence counted separately); corrected. Two StickLab pin transcription errors were also corrected against immutable upstream trees. Final download verification is tracked by [CI 49081674357](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49081674357); consult the actual outcome. Fixtures include real loopback HTTP with fake processes; no claim of real process or browser microphone acceptance.

Next: test actual local web apps in isolated native Firefox/Chromium, review licence/security, implement reviewed wrappers and Settings transport/host integration under claims, then DeepSeek verifies C260 before installation/readiness. No automatic publication of this candidate.

## Offline staging on the C260, 13 December 2026

StickLab, BeatSense and DrumCraft source trees were staged under `/home/jono/external-apps-stage/` with the pinned downloader; every blob hash verified. They are not installed and not exposed by the Settings catalogue.

StickLab was served from a loopback-only Python static server and opened in a separate Firefox profile on the C260. The full Today screen, workout options, navigation and local artwork rendered with no internet dependency. No external requests were made; the only non-local URL in the tree is an upstream project link in README/attribution, not a runtime fetch. Trainer microphone testing is still outstanding, and the full licence text is not present at the pinned upstream revision, so StickLab remains **not Ready**.

### StickLab privacy/microphone audit

Source inspection at the pinned revision found:

- `getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false}})`, used by the trainer.
- **No `MediaRecorder`, no audio upload, no `fetch`/XHR runtime calls.**
- Periodic state and workout recovery in `localStorage` only.

The app therefore requests live microphone input but does not record or transmit it. This is source evidence, not a physical microphone/timing acceptance. The separate Firefox test window loaded the complete Today screen from a loopback static server with no internet dependency.

StickLab remains **not Ready** until the full licence text is resolved and trainer microphone timing is tested on the C260. Its test window and local static server were closed; the BeatBox kiosk remained running.

### BeatSense offline/privacy audit

BeatSense was served from a loopback static server and opened in a separate Firefox profile on the C260. The BPM dial, rhythm meter, tempo graph and controls rendered with no network access.

Source inspection:

- `getUserMedia` is used for live tempo input.
- No `MediaRecorder` and no audio upload.
- History is stored in `localStorage` (`beatsense.history`).
- The service-worker fetch path is same-origin only, and registration is limited to HTTPS; the local HTTP server therefore runs without a service worker.
- The app remains **not Ready**: physical microphone tempo accuracy, quiet/noisy input, tempo changes and offline reload need acceptance.

### DrumCraft local build and privacy audit

DrumCraft was built locally from the pinned source with `npm ci --ignore-scripts` and `vite build`; the production bundle is three files (HTML, CSS, JS) under a local `/drumcraft/` base. It was served from a loopback static server and opened in a separate Firefox profile on the C260. The full tuner UI and lug diagram rendered with no internet access.

Source/build audit:

- `getUserMedia({audio:true})` for pitch detection.
- No `MediaRecorder`, upload or remote API call.
- No runtime external assets; the Vite bundle is self-contained.
- The upstream MIT licence is present.

DrumCraft remains **not Ready** until physical pitch accuracy, microphone privacy behaviour, install inventory and launch/return are accepted. Its local test server/window were closed; the BeatBox kiosk remained running.

### StickLab reviewed session open/return

StickLab was installed root-owned under `/opt/jonos-beatbox/external-apps/sticklab` and launched through the reviewed loopback session tool, not the Settings catalogue. On the C260 it opened fullscreen in a dedicated Firefox profile with the fixed **Return to BeatBox** button. Clicking Return closed the app session and removed its Firefox window; the BeatBox kiosk remained running underneath.

This proves the local open/return path and offline serving. It is **not** a Ready entry: Settings transport/inventory is not enabled, trainer microphone timing is untested, and the full upstream licence text is still unresolved.

### StickLab Trainer / Listen Mode test

The reviewed StickLab session was opened again and the **Trainer** page was reached. It showed the Adaptive Trainer, Single Paradiddle, start/target BPM, count-in and Listen Mode. The page explicitly states that raw audio is analysed only on-device, is never retained or uploaded, and that a mono microphone cannot identify hands independently.

The **Enable Listen Mode** control did not visibly change state under the automated click, so live microphone permission/onset acceptance is **not** confirmed. The session was closed manually; the BeatBox kiosk remained running. StickLab stays **not Ready**.

### DrumCraft physical microphone reading

In the reviewed DrumCraft session, the Firefox permission prompt offered **Built-in Audio Analog Stereo**. Allowing it started the tuner (`STOP` visible). Playing a snare sample near the C260 produced **344.6 Hz**, reported as **+69.6 Hz HIGH** against a 275 Hz target. This confirms live microphone acquisition and on-device pitch analysis in the external session, but it is a speaker sample, not a real drum head at a lug.

The fixed Return button was present, but the automated click did not close this run; the session was closed by terminating the reviewed session process. The kiosk remained running. DrumCraft stays **not Ready** until a real drum/lug reading and a clean Return are verified.

### BeatSense physical microphone/tempo result

In the reviewed BeatSense session, Firefox offered **Built-in Audio Analog Stereo**; allowing it started Listen Mode. Playing the 120 BPM reference pattern produced **average 121.5 BPM, range 120–122 BPM** on the C260, with the tempo graph updating. The fixed Return button then closed the session and left BeatBox running.

This is real local microphone/tempo evidence for BeatSense. Remaining before Ready: quiet/noisy input, deliberate tempo changes, and Settings catalogue/broker integration. No recording or upload occurred.
