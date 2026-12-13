# P0 acceptance — critical gift-ready release gates

13 December 2026. This is a supporting evidence matrix for the 23 outstanding P0 tasks in MASTER-BACKLOG.md, not a replacement task list or acceptance claim. No tasks are marked done on candidate tooling or fixture tests alone. Physical/stable reservations remain with the designated owner.

## Snapshot

Stable sequence 17, source `50e294424df59a9fa4ee877f29c79d03544d3ed7`; release owner evidence: 50e2944: v1.0.16 dedicated FLOOR lane and pad; Musicca floor-tom resolves FLOOR; app 114/114. Published is not installed. Main source blobs at this inspection:
- index.html: `391d0604c20e25f979ebb167192aa09a0d6ab0ed`
- drum-tutor.html: `95875c3927dea8a127ab78f06cb2e93eee5e0f13`
- beat-lab.html: `30437d61bdc36da16569dba71e4bc32283dccdf2`
All three pages were source-inspected; actual visual screenshots were not captured from these exact blobs.

## Critical task matrix

| ID | Gate | Evidence / remaining work |
|---|---|---|
| 147 | Audio source suspend | Read-only PipeWire node check implemented/tested; PulseAudio/effective policy and 60-second silence vs continuous hits remain physical. |
| 150 | Firefox kiosk profile | Read-only startup preferences and permission database audit implemented/tested. Source setup seeds startup.page=0 but lacks other audited first-run/crash preferences. Do not disable security updates globally. Explicit choice: grant only actual loopback origin in dedicated profile via reviewed supported browser UI/policy; no global permission bypass. Installer change and cold-start test pending. |
| 151 | Memory/OOM policy | Read-only earlyoom/systemd-oomd service inventory implemented/tested; verify actual memory pressure and safe restart with physical owner. Do not install or induce OOM on live device from this session. |
| 156 | Audio hop ≤12 ms | Active app:index claim 156. Owner must demonstrate actual analysis intervals independent of render and missed/late events, not merely timer interval. |
| 164 | Web Audio transport | Tutor clock candidate d03de83, 12/12 deterministic checks; apply after Studio lease handover, rerun existing musical acceptance tests and actual timing under stalls. Creator already uses 25 ms scheduler with 100 ms lookahead, band also uses an independent scheduler; physical jitter unverified. |
| 174 | Baseline and review | Source snapshot and contrast audit recorded below; actual baseline screenshots and per-principle visual review still required. |
| 175 | Shared visual system | Candidate 8998e97: spacing/type/radius/control-border/focus tokens; all three source transformations checked. Apply with page owners; computed-style and theme comparison pending. |
| 176 | Visual hierarchy | Source has framed Free Play stage, Studio score and Playground activity panels; initial viewport and primary-action owner review pending. |
| 177 | Startup and home | Six activity routes already present; generated artwork applied to Studio/Playground, home integration tool f750255 awaiting app:index. Verify native viewport and every destination. |
| 178 | Free Play transformation | Current page has stage, Play/Stop, effect browse, mic status, settings; verify all 12 original effects and grouping, artwork integration and no hidden controls. |
| 179 | Navigation and transport | Current pages have labelled links and existing cleanup handlers; compare actual route/focus restoration, unsaved state and duplicate mic/audio sessions. |
| 180 | Colour harmony | 025cd95 audit 84/102 PASS, 18 advisory low-contrast borders. 8998e97 proposed controls exceed 4:1 on all tested surfaces; computed state review and integration pending. |
| 181 | Typography | 8998e97 candidate 16px primary controls, 14px selected guidance, tabular numbers; native distance and compact viewport review pending. |
| 182 | Spacing and grouping | 8998e97 reusable spacing/radius tokens and minimum target sizes; apply/review real layout and all overflow states. |
| 190 | Settings structure | Current index contains settings/help, calibration, sound desk, update panel, version chooser. Organise into semantic sections without losing controls after app:index released. |
| 192 | Update/version UX | Current index includes both update and version controls; stable sequence 17 published. Verify actual retained-release list, offline/error/pin/resume/reload and desktop fallback on installed updater; source does not prove installed state. |
| 193 | Motion safety | Existing Canvas reduced-motion logic in Free Play/Playground; 8998e97 adds CSS OS preference rules and forced colours. Canvas motion/flash, live OS preference, static alternatives and all pages pending. |
| 194 | Accessibility | 025cd95/8998e97 contrast/focus/selected-state candidate; full computed accessibility, keyboard, screen-reader and 44px target review pending. |
| 195 | Responsive layout | Artwork browser gate 0d7d43c covers 1600×900,1366×768,1280×720,390×844; candidate target sizes checked structurally. Actual screenshots, 200% zoom and fullscreen recovery pending. |
| 196 | First run/failure | Existing demo/pad and microphone error text; permission denied/no device/unplug/reconnect and measured time-to-first-feedback pending. |
| 198 | Performance | 4b44290/c95402c benchmark tool and 5/5 native tests incl Chromium Canvas fixture; actual baseline/candidate measurements on C260, CPU/memory, audio events and 10% regression review remain. |
| 199 | Browser regression | Existing browser-smoke and artwork acceptance gate; benchmark fixture works but local environment blocks full app navigation, Firefox unavailable. Run Chromium/Firefox on permitted checkout; review actual screenshots and offline trace. |
| 200 | Owner release | Stable publication verified, no device adoption claim. Require screenshot contact sheet, owner acceptance, regression reports, installed hashes and retained previous release. |

## Verified independent deliverables

- [Semantic contrast audit](../tools/audit-visual-tokens.cjs), commit 025cd95, blob e980e65a1deea396e0bce41eece24d0397ea556d. 10/10 fixtures passed in JS execution runtime. 102 pairs inspected: 84 pass, 18 advisory border pairs need review, no failing text/action/focus pairs in this limited static token sample. Dark border #34445c gives 1.42–1.97:1; light #c1cfdf gives 1.36–1.58:1 across semantic surfaces. Decorative separators do not require the interactive-control contrast threshold; inspect actual control identification.
- [Shared accessibility candidate](../tools/integrate-visual-accessibility.cjs), 8998e97. 9 structural checks against three source pages; proposed dark #8292a8 and light #65758a control borders minimum 4.43:1 and 4.03:1 on sampled surfaces. CSS-only, no gameplay changes, no new network dependencies. Dry run by default; only apply under page claims and after reviewing current code. Not a WCAG certification.
- [Tutor audio-clock candidate](../tools/integrate-tutor-audio-clock.cjs), d03de83. 12/12 deterministic checks against Tutor blob e5a8a2e77308a8bed3b3ae3fe4144bff6d57d335; inline script compilation passed. Tests cover audio clock vs wall clock, metronome-only count-in, stale/duplicate cue refusal, wait hold, silent fallback and nonloop end. Source has since changed under its owner; rerun on latest source and reconcile any anchor changes. No real audio timing claim.
- [Frame benchmark](../tools/benchmark-browser.py) / [native tests](../tools/test-benchmark-browser.py), 4b44290/c95402c. 5/5 native tests passed incl real Chromium Canvas fixture. Exact locally tested Git blobs 3d7baadd5fb40724fa581d84ba4e20caf69ff475 and 5cc6c3ae514601f011a28e51e9a2a16aa086d37e verified. Records served HTML SHA-256 against local candidate, display RAF and instrumented Canvas cadence median/p95, long gaps and like-for-like comparison. Does not measure CPU/RAM/audio latency. Instrumentation itself has overhead; use same instrumentation for both releases.
- [Read-only kiosk readiness](../tools/check-kiosk-readiness.py) / [native fixtures](../tools/test-kiosk-readiness.py), 573076a/2f0e8a8. 6/6 native tests passed, exact blobs b426edfbb016491b4dc1e64349633f7b23820eb5 and 9ef48c4a0fefa444af56a896a82cb6d73f3e17c6. No microphone recording, no settings changed, no private origin printed. A configured policy is not physical acceptance.

## Execution order and handoff

1. Existing page owners finish and release their claims; reconcile with latest main, never replace their work with an older snapshot. Under the appropriate lease run the CSS and clock tools in dry-run mode; review source diffs and only then use --write. Integrate remaining Free Play art via existing transformer.
2. Run static and deterministic regressions, then the existing real-browser suites and artwork suite on a permitted checkout. Capture native and smaller viewport evidence in both themes, forced colours, reduced motion and 200% zoom. Review stage focus, readable labels, keyboard navigation, actual state transitions and failure recovery. Do not push screenshots containing private details.
3. On the physical machine run the read-only kiosk checker as the everyday desktop user. Verify the actual microphone origin via supported UI, no global bypass. Assess source suspend behavior after 60s silence; review OOM service thresholds and launcher restart with safe controlled tests. Do not change all system audio nodes or disable browser security updates to silence a kiosk prompt.
4. Measure same-device baseline/candidate using fixed settings, input, browser, viewport and duration. Benchmark command example: `python3 tools/benchmark-browser.py --url http://127.0.0.1:8765 --root /path/to/reviewed/candidate --machine-label C260 --scenario demo --output /tmp/beatbox-perf.json`. Use --baseline for matching earlier measurement; collect CPU/RAM and actual onset latency separately. No benchmark score has been invented.
5. Release owner verifies all critical gates and prepares a contact sheet for owner approval, then stable publication and independent device adoption. Preserve rollback. Do not count fixture tests, candidate CSS or published manifest as physical acceptance.

## Environment limitations

Direct GitHub checkout failed DNS resolution. Chromium navigation to both local HTTP and file URLs was blocked by administrator; in-memory Canvas fixture testing succeeded. Firefox not installed. Therefore no actual full-app screenshots, native full-app browser checks, physical metrics, installed kiosk inspection, owner approval or stable publication by this batch are claimed. All 23 critical tasks remain open as of this snapshot.

## Follow-up — actual integration after page handovers

- Task 156: separately completed and registered by the audio owner at 03:15 UTC; independent 10 ms timer, source and 114/114 app checks reported by that owner; published in sequence 18, v1.0.17.
- Commit `476b8315426fd923fc7fe882618735481a3f9bbe`: merged shared accessibility styling in Drum Studio and Playground, plus audio-clock transport in Tutor. Exact tested Git blobs: Studio `40c7f827a01734ee9b4e2101fc4f9b5f9a7e5fe5`, Playground `96ea1f816959d9f1d2c62d366be85c49bcbe8485`. Actual source extracted deterministic regressions: 42/42 Tutor and 297/297 musical polish checks passed, 12/12 new transport checks, 6/6 CSS structural checks, zero static audit findings. Task 164's software implementation is complete; physical scheduling latency and C260 performance remain separately covered by 198/199.
- Commit `81c1db97194260d24511ed4855f673896117a850`: merged nine generated artwork instances into Free Play, grouped Settings and applied shared accessible styling. Exact verified blob `753dea673599d7bb6b847a947b0e198efadd8322`; 16 artwork + 10 settings + 3 CSS structural checks passed, four inline script blocks byte-identical and compiled, zero static audit findings. Five semantic groups: Appearance, Sound and rhythm, Accessibility and display, Software updates and versions, Help and About. All existing labelled controls and IDs retained; no new service routes. Reproducible settings transformer `580e40d`.
- All three main pages now carry the generated artwork and shared accessibility CSS. The remaining design tasks require real browser computed-style/interaction checks, screenshot review and owner acceptance; no physical or aesthetic completion claimed solely on this basis.
- Stable sequence 18 was still pointing at the prior release on inspection. The new integrated source is on main but has not been published by this batch. Release owner must test exact integrated source, bump version and publish with verified hashes, retaining rollback.

Full browser navigation and direct clone remain unavailable in this environment. No installer or physical changes were made.

## Follow-up — 13 December, current P0 implementation batch

- Recent contributor-reported native Chromium and Firefox checks are recorded in registry tasks 108, 109, 113, 119, 121 and 122 and PRs 15, 16, 18–20. These cover keyboard navigation, fullscreen/focus recovery, microphone failure/reconnect and private-data reset. PR 10 reports both engines passed Free Play at four viewports, all 12 effect choices and six destinations; that is historical evidence, not a full re-run against current main.
- **178 software implementation complete:** 9e4830a adds static local previews for all 12 effects (no extra routes, animation or remote assets), preserves three effect groups and original choices; 325516b tests actual button construction, selection, input dispatch and classic/all mode filtering. 32/32 checks passed; previous real-browser effect/navigation evidence cited above. Current screenshot/layout and native device acceptance remain tasks 174, 176, 195, 199 and 200.
- **190 software implementation complete:** 77fff23 fixes the custom-pattern controls' hidden state, adds a directly wired About dialog action, labels both colour inputs, removes a duplicate reset from the visible tab order and links dialog controls. 0e1bcf5 validates the five actual groups, all settings IDs/defaults, actual settings function, direct sound desk/help/privacy routes, exact inline update clients and local privacy reset. 45/45 checks passed. Existing contributor keyboard and settings interaction evidence is from earlier commits; exact new full-browser review and installed updater service remain separate 192, 194, 195, 199 and 200 gates.
- **193 partial:** 2d833d3 integrates a shared persistent reduced-motion preference and OS priority on all three pages, 11/11 preference fixtures, 12 structural checks, 339/339 musical regressions. Native Chromium in-memory media-query fixture passed; full-app and flash acceptance still pending. [SHARED-MOTION.md](SHARED-MOTION.md).
- **150 partial:** 60af11e/6488437 implement a safe separate Firefox kiosk startup seeder, 8/8 native Python tests; no global microphone bypass or disabled security updates. Installer integration, actual Firefox startup/update prompt behavior and device permission acceptance remain open. [KIOSK-PROFILE.md](KIOSK-PROFILE.md).

Final source verification: index `73e6d20c10ffda46b194427d50e088b74a80e5ba`, Studio `dfcbba929fd9a712650392896ca1f394feef2d37`, Playground `81ece673f6ce69ffa6143c6b0aa26e63d746bf29`; 45 Settings and 32 effect checks rerun, zero static runtime audit findings. Current exact full-page native browser execution remains blocked in this connector environment; no direct physical or stable publication performed.
