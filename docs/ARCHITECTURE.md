# Architecture and contributor guide

Task 128. Source inspection 13 December 2026; this describes checked-in source, not an independent inspection of the installed Lenovo. The stable manifest at inspection was sequence 6, version 1.0.5, commit 4fe7a968a85880654217bfe6886862737c42b9f5. Always re-read it and the actual device status before maintenance.

## Runtime and trust boundaries

```text
Power on -> Mint/Xfce login -> desktop-session.sh -> launch.py
                                      |             |
                                 splash / audio     +-- loopback-only Python HTTP :8765
                                                    +-- isolated Firefox kiosk
                                                          |
                       index.html <-> drum-tutor.html <-> beat-lab.html
                           |              |                 |
                        microphone / Web Audio / Canvas2D / localStorage
                                                          |
                                        no external browser connections

Trusted Git main -> reviewed manifest -> restricted updater service
                         |                     |
                    immutable commit       verified local releases
                                               |
                                          atomic current selection
                                               |
                                        served HTML on next refresh
```

No Node server, backend database, account service or internet connection is needed for ordinary play. The developer tools are not runtime dependencies. Browser audio analysis uses the microphone only with permission; do not add recording or upload. The updater is a separate network-capable component, not a browser feature that downloads application code directly.

## Source map

| Source | Responsibility |
|---|---|
| [index.html](../index.html) | Free Play, visual effects, microphone, calibration, Sound Desk, version/about, local preferences; inspect `startMic`, `stop`, `render`, `drawStage`, `drawKit`, `settings`, `diagnostics`. |
| [drum-tutor.html](../drum-tutor.html) | 30 lessons, note grid, practice transport, synthesized cues, mic/tap input, progress, custom practice pattern. |
| [beat-lab.html](../beat-lab.html) | Original 4×16 sequencer, Playground arcade, jam band, adventure and stage; `startArcade`, `startBand`, `stopMic`, `paint` and visibility cleanup. |
| [modules/music-core.js](../modules/music-core.js), [modules/visual-worlds.js](../modules/visual-worlds.js), [modules/playground.js](../modules/playground.js), [audio-detector.js](../audio-detector.js) | Reusable original musical, visual and detector logic; some implementations are inlined into the HTML. Verify module changes actually reach the shipped page; editing a standalone module does not deploy it. |
| [modules/update-panel.js](../modules/update-panel.js), [modules/version-picker.js](../modules/version-picker.js) | Reviewed Settings candidates; integrate with restricted launcher before stable. See [UPDATE-PANEL.md](UPDATE-PANEL.md) and [VERSION-SWITCH.md](VERSION-SWITCH.md). |
| [setup-linux.sh](../setup-linux.sh), [preflight-linux.sh](../preflight-linux.sh) | Reviewed installation entrypoints, generated launcher and desktop configuration. Not part of unattended HTML updates. |
| [tools/publish-update.py](../tools/publish-update.py), [tools/auto-update.py](../tools/auto-update.py), [updates/stable.json](../updates/stable.json) | Publish and verify immutable app-only releases. |

Current source references: index blob 72b0756, tutor 18187bf, lab 01b0263, setup f6f9ff2. The launcher source in setup is not proof of the installed launcher bytes.

## Installed configuration and startup

- `/opt/jonos-beatbox`: served HTML, generated `launch.py`, `desktop-session.sh`, wallpaper and local support scripts. Managed releases live under `/opt/jonos-beatbox/managed/releases` with an atomic selection; do not overwrite managed symlinks by rerunning legacy setup.
- Kiosk user home: `~/.local/share/jonos-beatbox/firefox` (dedicated profile including local storage and microphone permission); Xfce autostart `~/.config/autostart/jonos-beatbox.desktop`; desktop shortcut starts the launcher. Keep administrator Firefox separate.
- Installer stores original hostname/hosts backup under `/var/lib/jonos-beatbox`. Preserve this and admin recovery; do not expose private paths, logs, IDs or credentials in Git.
- Existing launcher starts a threaded loopback server at `http://127.0.0.1:8765`, allows only GET/HEAD for the three pages, sets no-store/nosniff/no-referrer and restrictive CSP. Firefox starts with its isolated profile and kiosk unless `--windowed`, with `?lite=1&automic=1`. It retries nonzero exits at most three attempts with backoff, respects intentional exit and shuts down its server.
- Restricted updater service/timer and fixed libexec path are described in [AUTO-UPDATE.md](AUTO-UPDATE.md). Current stable manifest includes **three** HTML files; older documentation describing two files or sequence zero is historical. Candidate Settings routes use GET /update-status.json, POST /update-check, GET /update-versions.json and POST /update-version only, with reviewed service integration and CSP connect-src 'self'. Do not enable generic remote fetch, CORS or shell commands from the browser.

## Local data and compatibility

Use the same loopback origin and profile across releases; changing port/profile can make progress appear missing. Key families inspected in current pages:

| Key | Data |
|---|---|
| beatbox-v1 | Free Play mode, gain, brightness, palette, tempo and related settings |
| beatbox-best-v1 | Local best combo and hit total |
| beatbox-desk-v1, beatbox-input-v1 | Sound Desk preferences and selected input |
| beatbox-mode-set-v1, beatbox-theme-v1 | Mode selection and shared theme |
| beatbox-custom-v1, beatbox-progress-v1 | Tutor custom pattern and session history |
| beatbox-playground-v1 | Playground progress |
| beatbox-remix-v1 | Creative sequencer data |

Never publish real storage contents or device IDs. Treat saved JSON as untrusted, bound sizes, validate enums/numbers, recover safe defaults, preserve unknown compatible data where possible and test upgrade/downgrade. Reset only the relevant feature's data, not the entire browser profile. See [RECOVERY.md](RECOVERY.md) for backups.

## Contributing a visual effect safely

1. Read [AGENTS.md](../AGENTS.md), [MASTER-BACKLOG.md](MASTER-BACKLOG.md) and live claims. Claim the canonical task and `app:index` before editing Free Play; use a separate worktree/branch if another owner is integrating. Keep a current baseline and screenshot.
2. Inspect the current mode selector, defaults, original/all mode grouping, `render` dispatch and the existing draw helpers. Add a unique mode ID, readable option and preview, register it with the dispatch, preserve the existing options/defaults and persist compatible settings. For a Playground effect instead claim `file:beat-lab.html` and its relevant source module.
3. Implement a bounded Canvas2D draw function driven by existing analysis values and time delta. Keep audio analysis independent from paint; no new microphone or AudioContext per frame. Reuse arrays/paths where practical; clamp particle count, brightness and decay. Respect reduced motion, existing flash budget and quiet state; no flashing full-screen backgrounds. Never claim exact drum recognition from a room mic.
4. Reuse semantic palette and shared theme, clear labelled controls and keyboard focus. Avoid external fonts, libraries and asset loads. If source is maintained in a module, reconcile its inline copy; the stable allowlist does not serve arbitrary new JS/CSS files.
5. Add deterministic silence/hit/resize/reduced-motion regression cases using existing harnesses under the relevant test claim. Compare actual browser screenshots in both themes, native display size and narrow viewport; measure frame-time median/p95, visual response and CPU/RAM where possible. Avoid new paid CI or unnecessary heavyweight dependencies.
6. Run appropriate checks from a reviewed local checkout:
   ```sh
   node --test tests/app-behaviour.test.mjs
   node --test tests/audio-detector.test.cjs
   node tools/test-playground.cjs
   node tools/test-studio-modules.cjs
   node tools/audit-runtime.cjs --self-test
   node tools/audit-runtime.cjs
   python3 tools/test-local-server.py
   python3 tests/test-auto-update.py
   ```
   Run real Chromium/Firefox tests and offline navigation per current QA docs. Report skips and actual device limitations; static and simulated checks are not physical acceptance.
7. Commit and push tested work with screenshots and evidence. Keep claims valid before push, coordinate merge and release handoff. DeepSeek owns stable publication and real-device adoption. No installer edits or privileged changes merely to introduce an effect.

## Further reading

[Playground](PLAYGROUND.md), [Sound Desk](SOUND-DESK.md), [Design quality](DESIGN-QUALITY.md), [release audit](RELEASE-AUDIT.md), [parent quick start](PARENT-QUICK-START.md), [stable channel](../updates/README.md). The master backlog and actual installed version take precedence over dated implementation reports.
